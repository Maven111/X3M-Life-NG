'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Canvas, type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  Briefcase,
  CalendarCheck2,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { Badge, BrandLogo } from '@/components/ui';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { NotificationCenter } from '@/components/notifications/NotificationCenter';
import { agencySound } from '@/lib/audio/agencySoundEngine';
import type { NotificationItemDTO, QueryLetterPayload } from '@/services/notification.service';
import {
  createEthosWallTexture,
  createOakFloorTexture,
  createScreenTexture,
  createSignTexture,
  createTerrazzoTexture
} from './officeTextures';
import {
  ErgonomicChair,
  FramedPoster,
  PendantLight,
  PlanterDivider,
  PottedPlant,
  SnookerTable,
  WaterDispenser,
  WorkstationDesk
} from './OfficeFurniture';
import { OfficePlayerCharacter, type MoveCommand, type OfficeCharacterAppearance } from './OfficePlayerCharacter';
import {
  AgencyDailyEncounters,
  BREAKFAST_EVENT,
  BU_ALIGNMENT_EVENT,
  BU_BRAINSTORM_EVENT,
  BU_BRAINSTORM_REMINDER_EVENT,
  CD_PASSING_EVENT,
  CEO_WALKBY_EVENT,
  CHOWDECK_ARRIVED_EVENT,
  FloatingCharacterEventCard,
  GET_BACK_TO_WORK_EVENT,
  LEAD_ALIGNMENT_CHAT_EVENT,
  LUNCH_TIME_EVENT,
  TGIT_EVENT,
  WELCOME_RECEPTION_EVENT,
  WORK_REVIEW_LEAD_EVENT,
  createDryRunEvent,
  isCharacterAnchoredEvent,
  type AgencyEncounter
} from './AgencyDailyEncounters';
import {
  ChowdeckDeliveryScene3D,
  CreativeDirectorWalkbyNPC,
  DeskMealPlate3D,
  SteveBabaekoWalkbyNPC
} from './OfficePropsAndEvents3D';
import {
  classifyClickedZone,
  findOfficePath,
  getAssignedDeskInfo,
  isPointInsideOfficeSpace,
  type OfficeZoneKey
} from './officeNavigation';
import { VirtualJoystick } from './VirtualJoystick';
import { PlayerAttributesHUD } from './PlayerAttributesHUD';
import {
  DEFAULT_PLAYER_ATTRIBUTES,
  PLAYER_ATTRIBUTES_STORAGE_KEY,
  WORKDAY_LEDGER_STORAGE_KEY,
  applyPlayerAttributeDelta,
  computeWorkdayEnergyBreakdown,
  createWorkdayLedger,
  isWeekdayGameDay,
  markWorkdayCheckedIn,
  normalizePlayerAttributes,
  normalizeWorkdayLedgers,
  pruneWorkdayLedgers,
  recordWorkdayActivity as recordActivityInLedger,
  shouldSettleWorkdayLedger,
  type PlayerAttributes,
  type WorkdayActivityKey,
  type WorkdayClockSnapshot,
  type WorkdayEnergyLedger
} from './energySimulation';
import {
  AreaActionDock,
  FloatingObjectDock,
  FloatingSeatDock,
  type DockActionItem,
  type DockContextKey,
  type InteractiveObjectKey
} from './AreaActionDock';
import {
  BU_COLLEAGUES,
  OfficeNPCs,
  getBUAlignmentHuddleConversation,
  getLeadAlignmentConversation,
  getLeadReviewConversation,
  pickRandomBrainstormConversation,
  pickRandomConversation,
  pickRandomDryRunConversation,
  pickRandomPassingGreeting,
  pickRandomWeekendConversation,
  pickRandomWeekendPassingGreeting,
  resolveLeadForPlayer,
  shouldTriggerWeekendNpcChat,
  type ColleagueNPCConfig,
  type DialogueTurn
} from './OfficeNPCs';
import {
  PendingBriefsModal,
  WeekendWorkModal,
  buildDefaultPendingBriefs,
  type SystemBriefItem,
  type WeekendWorkStatus
} from './WeekendWorkAndBriefsUI';
import { LiveBriefsModal, type BriefAttemptResultDTO } from './LiveBriefsModal';
import type { EmployeeAssessmentOverviewDTO } from '@/services/brief-assessment.service';
import {
  LeaveApplicationModal,
  LeaveEligibilityPromptModal,
  ReturnFromWalkModal,
  RewardBurstOverlay,
  WellnessActionModal,
  WellnessQuickDock,
  type RewardBurstEvent,
  type WellnessActionKey
} from './RewardAndWellnessUI';
import {
  CareerPromotionModal,
  type CareerEligibilityDTO,
  type NegotiationRejectedDTO,
  type PromotionResultDTO
} from './CareerPromotionModal';
import { LifestyleModal, MyCollectionModal } from './LifestyleModal';
import {
  formatNaira,
  resolvePlayerGradeLevel,
  type EquippedLifestyleState,
  type LifestyleItem
} from './lifestyleCatalog';
import { EquippedDeskGear3D, EquippedVehicle3D } from './EquippedLifestyleProps3D';
import { WalletLedgerModal, type WalletTransactionDTO } from './WalletLedgerModal';

type CameraPresetKey = 'overview' | 'entrance' | 'reception' | 'bu1' | 'bu2' | 'bu3' | 'bu4';

const CAMERA_PRESETS: Record<
  CameraPresetKey,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: {
    label: 'Entire Building',
    pos: [-26.5, 20.6, 31.0],
    target: [-2.0, 0.8, 3.8]
  },
  entrance: {
    label: 'Office Compound',
    pos: [-24.5, 5.4, 14.2],
    target: [-12.0, 2.2, 3.8]
  },
  reception: {
    label: 'Reception',
    pos: [-1.4, 5.2, 11.4],
    target: [-6.6, 1.0, 3.2]
  },
  bu1: {
    label: 'BU1',
    pos: [0.5, 6.2, 2.2],
    target: [-6.6, 0.9, -4.8]
  },
  bu2: {
    label: 'BU2',
    pos: [11.8, 6.4, 3.4],
    target: [5.8, 0.9, -4.8]
  },
  bu3: {
    label: 'BU3',
    pos: [12.4, 5.8, 11.2],
    target: [5.8, 0.9, 3.6]
  },
  bu4: {
    label: 'BU4',
    pos: [-3.8, 7.6, 23.8],
    target: [5.8, 1.1, 14.8]
  }
};

function CameraController({
  preset,
  moveNonce,
  followPlayer,
  playerPosRef,
  controlsRef,
  onFollowInterrupt
}: {
  preset: CameraPresetKey;
  moveNonce: number;
  followPlayer: boolean;
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  controlsRef: React.MutableRefObject<any>;
  onFollowInterrupt?: () => void;
}) {
  const { camera, size } = useThree();
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const isLerping = useRef(false);
  const initializedRef = useRef(false);
  const followTargetTmp = useRef(new THREE.Vector3());
  const followDeltaTmp = useRef(new THREE.Vector3());

  const isPortrait = size.width < 768 || size.width / Math.max(1, size.height) < 0.85;

  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    const basePos = new THREE.Vector3(...cfg.pos);
    const baseTarget = new THREE.Vector3(...cfg.target);

    if (isPortrait) {
      if (preset === 'overview') {
        baseTarget.set(-7.5, 1.2, 2.8);
      } else if (preset === 'entrance') {
        baseTarget.set(-12.2, 2.3, 4.2);
      }
      const offset = basePos.clone().sub(baseTarget).multiplyScalar(1.42);
      basePos.copy(baseTarget).add(offset);
    }

    desiredPos.current.copy(basePos);
    desiredTarget.current.copy(baseTarget);

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov = isPortrait ? 45 : 34;
      if (camera.fov !== targetFov) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
    }

    if (!initializedRef.current) {
      initializedRef.current = true;
      camera.position.copy(basePos);
      if (controlsRef.current) {
        controlsRef.current.target.copy(baseTarget);
        controlsRef.current.update();
      }
      isLerping.current = false;
    } else if (!followPlayer) {
      isLerping.current = true;
    }
  }, [preset, moveNonce, isPortrait, camera, controlsRef, followPlayer]);

  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const stop = () => {
      isLerping.current = false;
      onFollowInterrupt?.();
    };
    ctrl.addEventListener('start', stop);
    return () => ctrl.removeEventListener('start', stop);
  }, [controlsRef, onFollowInterrupt]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    const dt = Math.min(delta, 0.05);

    if (followPlayer) {
      isLerping.current = false;
      followTargetTmp.current.set(
        playerPosRef.current.x,
        playerPosRef.current.y + 0.9,
        playerPosRef.current.z
      );
      const t = Math.min(1, dt * 3.0);
      const prevTarget = controlsRef.current.target;
      followDeltaTmp.current.subVectors(followTargetTmp.current, prevTarget).multiplyScalar(t);
      prevTarget.add(followDeltaTmp.current);
      camera.position.add(followDeltaTmp.current);
      // Keep camera safely elevated above walls & furniture
      if (camera.position.y < 5.2) {
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, 5.2, Math.min(1, dt * 4));
      }
      return;
    }

    if (!isLerping.current) return;
    const t = Math.min(1, dt * 4.2);
    camera.position.lerp(desiredPos.current, t);
    controlsRef.current.target.lerp(desiredTarget.current, t);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(desiredPos.current) < 0.04 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.04
    ) {
      isLerping.current = false;
    }
  });

  return null;
}

/**
 * Subtle glowing indicator on the player's assigned BU workstation desk.
 */
function AssignedDeskIndicator3D({
  deskPos,
  seatPos
}: {
  deskPos: [number, number, number];
  seatPos: [number, number, number];
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ringRef.current) return;
    const s = 1 + Math.sin(clock.getElapsedTime() * 3.0) * 0.06;
    ringRef.current.scale.set(s, s, 1);
  });

  return (
    <group>
      {/* Subtle amber halo under the player's assigned chair */}
      <mesh ref={ringRef} position={[seatPos[0], seatPos[1] + 0.025, seatPos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.42, 0.5, 28]} />
        <meshBasicMaterial color="#F59E0B" transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>
      {/* Crisp amber desk-edge nameplate accent */}
      <mesh position={[deskPos[0], deskPos[1] + 0.785, deskPos[2] + 0.34]}>
        <boxGeometry args={[0.36, 0.025, 0.06]} />
        <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.75} roughness={0.3} />
      </mesh>
    </group>
  );
}

/**
 * Subtle 3D destination ring + inner pulse for click/tap-to-move feedback.
 */
function DestinationMarker3D({
  marker
}: {
  marker: { pos: THREE.Vector3; active: boolean } | null;
}) {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerDotRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (outerRingRef.current && marker?.active) {
      const pulse = 1 + Math.sin(t * 5.2) * 0.12;
      outerRingRef.current.scale.set(pulse, pulse, 1);
      outerRingRef.current.rotation.z = t * 0.9;
    }
    if (innerDotRef.current && marker?.active) {
      const dotPulse = 0.85 + Math.cos(t * 5.2) * 0.2;
      innerDotRef.current.scale.set(dotPulse, dotPulse, 1);
    }
  });

  if (!marker?.active) return null;

  return (
    <group position={[marker.pos.x, marker.pos.y + 0.032, marker.pos.z]}>
      <mesh ref={outerRingRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.26, 0.35, 28]} />
        <meshBasicMaterial color="#F59E0B" transparent opacity={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={innerDotRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <circleGeometry args={[0.11, 20]} />
        <meshBasicMaterial color="#E11D48" transparent opacity={0.92} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function ZoneSign({
  position,
  rotation = [0, 0, 0],
  code,
  accentHex
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  code: string;
  accentHex: string;
}) {
  const tex = useMemo(
    () => createSignTexture(code, '', accentHex),
    [code, accentHex]
  );
  useEffect(() => () => tex?.dispose(), [tex]);

  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[2.0, 0.62, 0.07]} />
        <meshStandardMaterial color="#141820" roughness={0.42} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.038]}>
        <planeGeometry args={[1.94, 0.56]} />
        <meshStandardMaterial map={tex ?? undefined} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0, -0.038]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[1.94, 0.56]} />
        <meshStandardMaterial map={tex ?? undefined} roughness={0.38} />
      </mesh>
    </group>
  );
}

function OutdoorTree({
  position,
  scale = 1
}: {
  position: [number, number, number];
  scale?: number;
}) {
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.17, 2.1, 8]} />
        <meshStandardMaterial color="#5C4033" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.35, 0]}>
        <sphereGeometry args={[0.92, 12, 10]} />
        <meshStandardMaterial color="#2D5A3D" roughness={0.86} />
      </mesh>
      <mesh position={[0.48, 2.05, 0.32]}>
        <sphereGeometry args={[0.62, 10, 8]} />
        <meshStandardMaterial color="#356B47" roughness={0.86} />
      </mesh>
      <mesh position={[-0.45, 2.1, -0.28]}>
        <sphereGeometry args={[0.58, 10, 8]} />
        <meshStandardMaterial color="#254C33" roughness={0.88} />
      </mesh>
    </group>
  );
}

function NeighborBuilding({
  position,
  size,
  wallColor = '#464C59',
  roofColor = '#2B303B',
  windows = 3,
  pitched = false
}: {
  position: [number, number, number];
  size: [number, number, number];
  wallColor?: string;
  roofColor?: string;
  windows?: number;
  pitched?: boolean;
}) {
  const [w, h, d] = size;
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]} receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={wallColor} roughness={0.88} />
      </mesh>
      {pitched ? (
        <mesh position={[0, h + 0.55, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[Math.max(w, d) * 0.62, 1.1, 4]} />
          <meshStandardMaterial color={roofColor} roughness={0.85} />
        </mesh>
      ) : (
        <mesh position={[0, h + 0.09, 0]}>
          <boxGeometry args={[w + 0.18, 0.18, d + 0.18]} />
          <meshStandardMaterial color={roofColor} roughness={0.82} />
        </mesh>
      )}
      {/* Subtle recessed window bands along front (+z) and east (+x) sides */}
      {Array.from({ length: windows }).map((_, idx) => {
        const offset = ((idx + 0.5) / windows - 0.5) * (w * 0.72);
        return (
          <mesh key={idx} position={[offset, h * 0.58, d / 2 + 0.02]}>
            <planeGeometry args={[Math.min(0.9, (w * 0.52) / windows), 0.72]} />
            <meshStandardMaterial color="#1B2230" roughness={0.35} metalness={0.3} />
          </mesh>
        );
      })}
    </group>
  );
}

function ParkedCar({
  position,
  rotation = [0, 0, 0],
  bodyColor = '#1F2937'
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  bodyColor?: string;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.54, 4.1]} />
        <meshStandardMaterial color={bodyColor} roughness={0.28} metalness={0.7} />
      </mesh>
      <mesh position={[0, 0.88, -0.2]} castShadow>
        <boxGeometry args={[1.68, 0.44, 2.15]} />
        <meshStandardMaterial color="#111827" roughness={0.2} metalness={0.5} />
      </mesh>
      {[
        [-0.95, 1.28],
        [0.95, 1.28],
        [-0.95, -1.28],
        [0.95, -1.28]
      ].map(([wx, wz], idx) => (
        <mesh key={idx} position={[wx, 0.28, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.2, 16]} />
          <meshStandardMaterial color="#111318" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Surrounding Lagos Studio Compound & Authentic X3M Ideas HQ Front Building Facade:
 * Faithfully reflects `Assets/Brand/x3m-office-exterior.png` — brushed charcoal-grey Alucobond
 * upper fascia, raised glossy jet-black corner signage block with official X3M Ideas logo mounted
 * on top, continuous bold crimson horizontal stripe wrapping the corner, white storefront trim,
 * interlocking paved courtyard, open wrought-iron gate, bollards, foliage, & parked cars.
 */
function ExteriorEnvironment() {
  const [buildingLogoTex, setBuildingLogoTex] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();
    loader.load('/images/x3m-logo-light.png', (tex) => {
      if (!active) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      setBuildingLogoTex(tex);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => () => buildingLogoTex?.dispose(), [buildingLogoTex]);

  return (
    <group>
      {/* Compound Landscape Ground Plane */}
      <mesh position={[-3.5, -0.32, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[88, 68]} />
        <meshStandardMaterial color="#1D222D" roughness={0.92} />
      </mesh>

      {/* Subtle Perimeter Grass & Sidewalk Verges surrounding the compound */}
      <mesh position={[-25.8, -0.06, 0]} receiveShadow>
        <boxGeometry args={[5.2, 0.04, 34.0]} />
        <meshStandardMaterial color="#27323D" roughness={0.92} />
      </mesh>
      <mesh position={[0, -0.08, -13.2]} receiveShadow>
        <boxGeometry args={[36.0, 0.04, 8.2]} />
        <meshStandardMaterial color="#26332D" roughness={0.94} />
      </mesh>
      <mesh position={[15.5, -0.08, 0]} receiveShadow>
        <boxGeometry args={[7.2, 0.04, 24.0]} />
        <meshStandardMaterial color="#26332D" roughness={0.94} />
      </mesh>

      {/* Exterior Interlocking Stone Forecourt outside Front Facade (x: -18.8 .. -12.1) */}
      <mesh position={[-15.45, -0.015, 0]} receiveShadow>
        <boxGeometry args={[6.7, 0.04, 18.6]} />
        <meshStandardMaterial color="#CFC4B0" roughness={0.86} />
      </mesh>

      {/* Subtle Courtyard Paver Band leading from Gate straight to Glass Doors */}
      <mesh position={[-15.45, 0.008, 5.4]} receiveShadow>
        <boxGeometry args={[6.7, 0.01, 2.8]} />
        <meshStandardMaterial color="#E0D8C8" roughness={0.82} />
      </mesh>

      {/* Outer Lagos Asphalt Road, Dashed Lane & Concrete Sidewalk Curb */}
      <mesh position={[-21.2, -0.04, 0]} receiveShadow>
        <boxGeometry args={[4.8, 0.04, 30.0]} />
        <meshStandardMaterial color="#252933" roughness={0.9} />
      </mesh>
      {[-11, -7, -3, 1, 5, 9, 13].map((lz, i) => (
        <mesh key={i} position={[-21.2, -0.015, lz]}>
          <boxGeometry args={[0.14, 0.01, 1.8]} />
          <meshStandardMaterial color="#E5E7EB" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[-18.85, 0.02, 0]} receiveShadow>
        <boxGeometry args={[0.18, 0.08, 28.0]} />
        <meshStandardMaterial color="#9CA3AF" roughness={0.85} />
      </mesh>

      {/* =====================================================================
          AUTHENTIC X3M IDEAS HQ FRONT FACADE (x = -12.16 facing -x + corner)
          ===================================================================== */}
      <group>
        {/* 1. Brushed Charcoal-Grey Alucobond Upper Fascia (z: -9.12 .. +3.90, y: 3.30 .. 4.48) */}
        <mesh position={[-12.17, 3.89, -2.61]} castShadow receiveShadow>
          <boxGeometry args={[0.12, 1.18, 13.02]} />
          <meshStandardMaterial color="#626871" roughness={0.34} metalness={0.42} />
        </mesh>
        {/* Crisp vertical Alucobond panel joint seams along grey fascia */}
        {[-7.5, -5.6, -3.7, -1.8, 0.1, 2.0].map((sz, i) => (
          <mesh key={i} position={[-12.235, 3.89, sz]}>
            <boxGeometry args={[0.015, 1.16, 0.025]} />
            <meshStandardMaterial color="#2C313A" roughness={0.5} />
          </mesh>
        ))}

        {/* 2. Raised Glossy Jet-Black Architectural Signage Crown on Top Front Corner (z: +3.90 .. +9.16, y: 3.30 .. 5.05) */}
        <mesh position={[-12.19, 4.175, 6.53]} castShadow receiveShadow>
          <boxGeometry args={[0.18, 1.75, 5.26]} />
          <meshStandardMaterial color="#0D1016" roughness={0.18} metalness={0.48} />
        </mesh>
        {/* Top parapet coping trim along the entire facade crown */}
        <mesh position={[-12.18, 4.50, -2.61]}>
          <boxGeometry args={[0.18, 0.06, 13.04]} />
          <meshStandardMaterial color="#181C24" roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[-12.20, 5.07, 6.53]}>
          <boxGeometry args={[0.22, 0.06, 5.30]} />
          <meshStandardMaterial color="#1F2430" roughness={0.3} metalness={0.55} />
        </mesh>

        {/* Official X3M IDEAS Logo Mounted on the Top Side of the Building Structure */}
        {buildingLogoTex && (
          <mesh position={[-12.30, 4.22, 6.55]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[3.55, 1.18]} />
            <meshStandardMaterial
              map={buildingLogoTex}
              transparent
              roughness={0.22}
              metalness={0.12}
              emissive="#FFFFFF"
              emissiveMap={buildingLogoTex}
              emissiveIntensity={0.42}
            />
          </mesh>
        )}

        {/* 3. Continuous Bold Crimson Red Horizontal Band wrapping Front & South-West Corner */}
        <mesh position={[-12.22, 3.17, 0.02]} castShadow>
          <boxGeometry args={[0.16, 0.26, 18.32]} />
          <meshStandardMaterial color="#D91628" roughness={0.28} metalness={0.22} />
        </mesh>

        {/* 4. Glossy Jet-Black Lower Alucobond Cladding at Front-Right Corner (z: +7.10 .. +9.16, y: 0 .. 3.04) */}
        <mesh position={[-12.19, 1.52, 8.13]} castShadow receiveShadow>
          <boxGeometry args={[0.16, 3.04, 2.06]} />
          <meshStandardMaterial color="#0D1016" roughness={0.18} metalness={0.48} />
        </mesh>
        {/* Alucobond horizontal panel seam across lower black corner */}
        <mesh position={[-12.275, 1.52, 8.13]}>
          <boxGeometry args={[0.015, 0.025, 2.06]} />
          <meshStandardMaterial color="#272C35" roughness={0.5} />
        </mesh>

        {/* 5. Glossy Black + Red Corner Return on South-West Edge (x: -12.24 .. -10.35, z = +9.13) */}
        <mesh position={[-11.30, 1.52, 9.13]} castShadow receiveShadow>
          <boxGeometry args={[1.92, 3.04, 0.16]} />
          <meshStandardMaterial color="#0D1016" roughness={0.18} metalness={0.48} />
        </mesh>
        <mesh position={[-11.30, 3.17, 9.14]} castShadow>
          <boxGeometry args={[1.94, 0.26, 0.18]} />
          <meshStandardMaterial color="#D91628" roughness={0.28} metalness={0.22} />
        </mesh>
        <mesh position={[-11.30, 4.175, 9.13]} castShadow receiveShadow>
          <boxGeometry args={[1.92, 1.75, 0.18]} />
          <meshStandardMaterial color="#0D1016" roughness={0.18} metalness={0.48} />
        </mesh>

        {/* 6. Crisp Off-White Storefront Exterior Surround & Red Wall-Mounted Fire Extinguisher */}
        <mesh position={[-12.16, 1.52, -6.10]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 3.04, 5.84]} />
          <meshStandardMaterial color="#E5E7EB" roughness={0.72} />
        </mesh>
        <mesh position={[-12.16, 0.36, 0.20]} receiveShadow>
          <boxGeometry args={[0.08, 0.72, 6.80]} />
          <meshStandardMaterial color="#E5E7EB" roughness={0.72} />
        </mesh>
        {/* White pillar strip between glass entrance & black corner with miniature red fire extinguisher */}
        <mesh position={[-12.17, 1.52, 6.96]}>
          <boxGeometry args={[0.09, 3.04, 0.28]} />
          <meshStandardMaterial color="#E5E7EB" roughness={0.72} />
        </mesh>
        <mesh position={[-12.24, 1.48, 6.96]} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.42, 12]} />
          <meshStandardMaterial color="#DC2626" roughness={0.32} metalness={0.25} />
        </mesh>
      </group>

      {/* Perimeter Compound Fence & Open Entrance Gate at x = -17.4 */}
      <group position={[-17.4, 0, 0]}>
        {/* Low Plaster Fence Wall (Left of gate: z -9.2 .. +3.6) */}
        <mesh position={[0, 0.45, -2.8]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.9, 12.8]} />
          <meshStandardMaterial color="#8E949E" roughness={0.85} />
        </mesh>
        {/* Wrought-Iron Picket Top along left fence */}
        {Array.from({ length: 24 }).map((_, i) => (
          <mesh key={i} position={[0, 1.15, -8.8 + i * 0.52]}>
            <boxGeometry args={[0.04, 0.62, 0.04]} />
            <meshStandardMaterial color="#14171F" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 1.44, -2.8]}>
          <boxGeometry args={[0.06, 0.05, 12.6]} />
          <meshStandardMaterial color="#14171F" metalness={0.7} roughness={0.35} />
        </mesh>

        {/* Right Side Plaster Pier (z: +7.1 .. +9.2) */}
        <mesh position={[0, 0.45, 8.15]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 0.9, 2.1]} />
          <meshStandardMaterial color="#8E949E" roughness={0.85} />
        </mesh>

        {/* Gate Pillars flanking entrance at z = 3.7 and z = 7.1 */}
        {[3.7, 7.1].map((gz, i) => (
          <group key={i} position={[0, 0, gz]}>
            <mesh position={[0, 1.05, 0]} castShadow>
              <boxGeometry args={[0.38, 2.1, 0.38]} />
              <meshStandardMaterial color="#181C24" roughness={0.45} metalness={0.25} />
            </mesh>
            {/* Warm Gate Pillar Lantern Cap */}
            <mesh position={[0, 2.16, 0]}>
              <boxGeometry args={[0.42, 0.09, 0.42]} />
              <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.65} />
            </mesh>
          </group>
        ))}

        {/* Swung-Open Black Wrought-Iron Gate Leaves welcoming player through */}
        {[
          { z: 3.7, rotY: Math.PI * 0.42 },
          { z: 7.1, rotY: -Math.PI * 0.42 }
        ].map((leaf, i) => (
          <group key={i} position={[0, 0, leaf.z]} rotation={[0, leaf.rotY, 0]}>
            <group position={[0.75, 0.92, 0]}>
              <mesh castShadow>
                <boxGeometry args={[1.48, 0.06, 0.05]} />
                <meshStandardMaterial color="#14171F" metalness={0.75} roughness={0.3} />
              </mesh>
              <mesh position={[0, 0.65, 0]}>
                <boxGeometry args={[1.48, 0.06, 0.05]} />
                <meshStandardMaterial color="#14171F" metalness={0.75} roughness={0.3} />
              </mesh>
              <mesh position={[0, -0.65, 0]}>
                <boxGeometry args={[1.48, 0.06, 0.05]} />
                <meshStandardMaterial color="#14171F" metalness={0.75} roughness={0.3} />
              </mesh>
              {[-0.55, -0.28, 0, 0.28, 0.55].map((px, k) => (
                <mesh key={k} position={[px, 0, 0]}>
                  <boxGeometry args={[0.04, 1.35, 0.04]} />
                  <meshStandardMaterial color="#14171F" metalness={0.75} roughness={0.3} />
                </mesh>
              ))}
            </group>
          </group>
        ))}
      </group>

      {/* Modern Walkway Bollard Lights leading from Gate to Glass Doors */}
      {[
        [-15.6, 3.8],
        [-15.6, 7.0],
        [-13.4, 3.8],
        [-13.4, 7.0]
      ].map(([bx, bz], i) => (
        <group key={i} position={[bx, 0, bz]}>
          <mesh position={[0, 0.34, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.06, 0.68, 10]} />
            <meshStandardMaterial color="#181C24" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.64, 0]}>
            <cylinderGeometry args={[0.052, 0.052, 0.09, 10]} />
            <meshStandardMaterial color="#FFFBEB" emissive="#F59E0B" emissiveIntensity={1.1} />
          </mesh>
        </group>
      ))}

      {/* Exterior Compound Tropical Trees & Shrubs */}
      <PottedPlant position={[-16.4, 0, -0.6]} scale={1.55} variant="fig" />
      <PottedPlant position={[-16.4, 0, -5.2]} scale={1.45} variant="monstera" />
      <PottedPlant position={[-13.3, 0, 8.2]} scale={1.2} variant="fig" />
      <PottedPlant position={[-16.6, 0, 8.5]} scale={1.1} variant="snake" />

      {/* Parked Agency Car in Courtyard Bay */}
      <ParkedCar position={[-14.8, 0, -1.8]} rotation={[0, 0.08, 0]} bodyColor="#1F2937" />

      {/* =====================================================================
          INTERLOCKED 2-CAR PARKING SPACE BESIDE MAIN BUILDING ENTRANCE (SOUTH APRON)
          ===================================================================== */}
      <group position={[-6.2, 0, 12.6]}>
        {/* Curb Border */}
        <mesh position={[0, 0.02, 0]} receiveShadow>
          <boxGeometry args={[7.2, 0.08, 6.2]} />
          <meshStandardMaterial color="#9CA3AF" roughness={0.85} />
        </mesh>
        {/* Interlocking Cobblestone Paver Pad */}
        <mesh position={[0, 0.045, 0]} receiveShadow>
          <boxGeometry args={[6.8, 0.05, 5.8]} />
          <meshStandardMaterial color="#BEB4A2" roughness={0.88} />
        </mesh>
        {/* Subtle Interlock Paver Grid Lines */}
        {[-2.4, -1.2, 0, 1.2, 2.4].map((px, idx) => (
          <mesh key={idx} position={[px, 0.072, 0]}>
            <boxGeometry args={[0.04, 0.005, 5.7]} />
            <meshStandardMaterial color="#A39987" roughness={0.9} />
          </mesh>
        ))}
        {/* Painted White 2-Bay Divider & Perimeter Lines */}
        <mesh position={[0, 0.075, 0]}>
          <boxGeometry args={[0.1, 0.006, 5.2]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
        </mesh>
        <mesh position={[-3.15, 0.075, 0]}>
          <boxGeometry args={[0.08, 0.006, 5.2]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
        </mesh>
        <mesh position={[3.15, 0.075, 0]}>
          <boxGeometry args={[0.08, 0.006, 5.2]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
        </mesh>
        {/* Concrete Wheel Stops */}
        {[-1.55, 1.55].map((wx, idx) => (
          <mesh key={idx} position={[wx, 0.12, -2.1]} castShadow>
            <boxGeometry args={[1.7, 0.14, 0.24]} />
            <meshStandardMaterial color="#E5E7EB" roughness={0.8} />
          </mesh>
        ))}
        {/* Two Parked Cars Accommodated Side-by-Side */}
        <ParkedCar position={[-1.55, 0.07, 0.1]} rotation={[0, 0, 0]} bodyColor="#1E293B" />
        <ParkedCar position={[1.55, 0.07, 0.1]} rotation={[0, 0, 0]} bodyColor="#374151" />
      </group>

      {/* =====================================================================
          LEAD-IN ROAD FROM BU3 (MAIN BUILDING) -> BU4 SIDE BREAK-AWAY STAIRS
          ===================================================================== */}
      <group position={[6.2, 0, 10.7]}>
        <mesh position={[0, 0.015, 0]} receiveShadow>
          <boxGeometry args={[2.8, 0.04, 3.2]} />
          <meshStandardMaterial color="#9CA3AF" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.035, 0]} receiveShadow>
          <boxGeometry args={[2.4, 0.03, 3.2]} />
          <meshStandardMaterial color="#D6CEC0" roughness={0.84} />
        </mesh>
      </group>

      {/* Compact Lagos Compound Security Gatehouse beside Entrance Gate */}
      <group position={[-16.1, 0, 8.2]}>
        <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.85, 2.2, 1.65]} />
          <meshStandardMaterial color="#D6D3CD" roughness={0.82} />
        </mesh>
        <mesh position={[0, 2.28, 0]} castShadow>
          <boxGeometry args={[2.15, 0.16, 1.95]} />
          <meshStandardMaterial color="#181C24" roughness={0.45} metalness={0.3} />
        </mesh>
        {/* Guard Window facing gate walkway */}
        <mesh position={[0, 1.35, -0.84]}>
          <planeGeometry args={[1.15, 0.72]} />
          <meshStandardMaterial color="#111827" roughness={0.2} metalness={0.45} />
        </mesh>
      </group>

      {/* Streetlamps along the Lagos Road Sidewalk */}
      {[-8.5, 1.0, 10.5].map((lz, i) => (
        <group key={i} position={[-19.0, 0, lz]}>
          <mesh position={[0, 2.2, 0]}>
            <cylinderGeometry args={[0.055, 0.08, 4.4, 8]} />
            <meshStandardMaterial color="#272C35" metalness={0.65} roughness={0.4} />
          </mesh>
          <mesh position={[-0.38, 4.35, 0]}>
            <boxGeometry args={[0.82, 0.08, 0.14]} />
            <meshStandardMaterial color="#272C35" metalness={0.65} roughness={0.4} />
          </mesh>
          <mesh position={[-0.68, 4.28, 0]}>
            <boxGeometry args={[0.26, 0.06, 0.12]} />
            <meshStandardMaterial color="#FFFBEB" emissive="#FDE68A" emissiveIntensity={1.0} />
          </mesh>
        </group>
      ))}

      {/* Stylised Lagos Yellow-and-Black Danfo Minibus on Outer Street */}
      <group position={[-21.2, 0, -8.2]}>
        <mesh position={[0, 0.78, 0]} castShadow>
          <boxGeometry args={[1.82, 1.28, 4.0]} />
          <meshStandardMaterial color="#EAB308" roughness={0.42} metalness={0.18} />
        </mesh>
        <mesh position={[0, 0.62, 0]}>
          <boxGeometry args={[1.85, 0.16, 4.02]} />
          <meshStandardMaterial color="#111318" roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.08, 0]}>
          <boxGeometry args={[1.84, 0.34, 3.3]} />
          <meshStandardMaterial color="#1F2937" roughness={0.22} metalness={0.35} />
        </mesh>
        {[
          [-0.86, 1.22],
          [0.86, 1.22],
          [-0.86, -1.22],
          [0.86, -1.22]
        ].map(([wx, wz], idx) => (
          <mesh key={idx} position={[wx, 0.28, wz]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.28, 0.28, 0.2, 12]} />
            <meshStandardMaterial color="#111318" roughness={0.85} />
          </mesh>
        ))}
      </group>

      {/* Understated Neighboring Lagos Buildings & Structures (muted palette so X3M HQ remains the hero) */}
      {/* West across the street */}
      <NeighborBuilding position={[-27.8, 0, -6.5]} size={[4.6, 4.8, 7.6]} wallColor="#4A4E59" roofColor="#262A33" windows={3} />
      <NeighborBuilding position={[-27.5, 0, 5.4]} size={[4.2, 3.1, 6.4]} wallColor="#554C47" roofColor="#2B2E36" windows={2} />
      {/* North behind the compound */}
      <NeighborBuilding position={[-4.5, 0, -14.8]} size={[8.6, 3.8, 4.6]} wallColor="#464D57" roofColor="#262B34" windows={4} />
      <NeighborBuilding position={[7.8, 0, -14.6]} size={[6.8, 3.0, 4.4]} wallColor="#524D48" roofColor="#3B312E" windows={3} pitched />
      {/* East auxiliary utility structure */}
      <NeighborBuilding position={[16.2, 0, -5.2]} size={[3.2, 2.4, 3.8]} wallColor="#3F4550" roofColor="#22262F" windows={1} />

      {/* Lush Surrounding Lagos Trees framing the Neighborhood */}
      <OutdoorTree position={[-24.2, 0, -1.2]} scale={1.15} />
      <OutdoorTree position={[-24.1, 0, 10.6]} scale={1.05} />
      <OutdoorTree position={[-15.6, 0, -11.4]} scale={1.25} />
      <OutdoorTree position={[-10.2, 0, -12.6]} scale={1.1} />
      <OutdoorTree position={[1.8, 0, -12.6]} scale={1.2} />
      <OutdoorTree position={[14.2, 0, -10.4]} scale={1.15} />
      <OutdoorTree position={[15.2, 0, 2.4]} scale={1.05} />
      <OutdoorTree position={[14.5, 0, 9.6]} scale={1.1} />
      <OutdoorTree position={[12.0, 0, 16.4]} scale={1.1} />
    </group>
  );
}

/**
 * Reception Area: Sliding/opening double glass entrance portal, fluted-oak & white-marble
 * reception desk with ONLY the official "X" emblem in front, full X3M wall signage behind, and visitor lounge.
 */
function ReceptionArea({
  doorOpenRef,
  onSelectObject
}: {
  doorOpenRef: React.MutableRefObject<number>;
  onSelectObject?: (obj: InteractiveObjectKey, pos: [number, number, number]) => void;
}) {
  const [logoTex, setLogoTex] = useState<THREE.Texture | null>(null);
  const [xMarkTex, setXMarkTex] = useState<THREE.Texture | null>(null);
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);

  const receptionScreenTex = useMemo(
    () => createScreenTexture('X3M RECEPTION · VISITOR CHECK-IN', '#E11D48', 'moodboard'),
    []
  );

  useEffect(() => {
    let mounted = true;
    const loader = new THREE.TextureLoader();

    loader.load('/images/x3m-logo-light.png', (tex) => {
      if (!mounted) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      setLogoTex(tex);
    });

    loader.load('/images/x3m-x-mark.png', (tex) => {
      if (!mounted) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      setXMarkTex(tex);
    });

    return () => {
      mounted = false;
      receptionScreenTex?.dispose();
    };
  }, [receptionScreenTex]);

  useEffect(() => () => logoTex?.dispose(), [logoTex]);
  useEffect(() => () => xMarkTex?.dispose(), [xMarkTex]);

  // Smoothly open double glass doors as character walks through
  useFrame((_, delta) => {
    const targetOpen = doorOpenRef.current;
    if (leftDoorRef.current && rightDoorRef.current) {
      const targetLeftZ = -0.62 - targetOpen * 0.88;
      const targetRightZ = 0.62 + targetOpen * 0.88;
      const k = Math.min(1, delta * 8);
      leftDoorRef.current.position.x = THREE.MathUtils.lerp(leftDoorRef.current.position.x, targetLeftZ, k);
      rightDoorRef.current.position.x = THREE.MathUtils.lerp(rightDoorRef.current.position.x, targetRightZ, k);
    }
  });

  return (
    <group>
      {/* 1. Identifiable Main Glass Entrance Portal on Front-Left Wall */}
      <group position={[-11.88, 0, 5.4]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[-1.45, 1.45, 0]} castShadow>
          <boxGeometry args={[0.16, 2.9, 0.24]} />
          <meshStandardMaterial color="#161922" roughness={0.4} metalness={0.65} />
        </mesh>
        <mesh position={[1.45, 1.45, 0]} castShadow>
          <boxGeometry args={[0.16, 2.9, 0.24]} />
          <meshStandardMaterial color="#161922" roughness={0.4} metalness={0.65} />
        </mesh>
        <mesh position={[0, 2.86, 0]} castShadow>
          <boxGeometry args={[3.06, 0.22, 0.28]} />
          <meshStandardMaterial color="#161922" roughness={0.4} metalness={0.65} />
        </mesh>
        <mesh position={[0, 2.73, 0.15]}>
          <boxGeometry args={[2.92, 0.06, 0.04]} />
          <meshStandardMaterial color="#E11D48" emissive="#E11D48" emissiveIntensity={0.35} roughness={0.35} />
        </mesh>

        {/* Animated sliding double glass doors */}
        <group ref={leftDoorRef} position={[-0.62, 1.32, 0]}>
          <mesh>
            <boxGeometry args={[1.22, 2.6, 0.04]} />
            <meshPhysicalMaterial color="#E0F2FE" transparent opacity={0.32} roughness={0.08} metalness={0.1} />
          </mesh>
          <mesh position={[0.46, -0.1, 0.06]}>
            <cylinderGeometry args={[0.018, 0.018, 0.62, 10]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        <group ref={rightDoorRef} position={[0.62, 1.32, 0]}>
          <mesh>
            <boxGeometry args={[1.22, 2.6, 0.04]} />
            <meshPhysicalMaterial color="#E0F2FE" transparent opacity={0.32} roughness={0.08} metalness={0.1} />
          </mesh>
          <mesh position={[-0.46, -0.1, 0.06]}>
            <cylinderGeometry args={[0.018, 0.018, 0.62, 10]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>

        {/* Entrance threshold kept clean (dark mat removed) */}
      </group>

      {/* 2. Freestanding Signature X3M Branding Feature Wall behind Reception */}
      <group position={[-6.8, 0, 1.0]}>
        <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 3.0, 0.24]} />
          <meshStandardMaterial color="#181C24" roughness={0.48} metalness={0.22} />
        </mesh>
        <mesh position={[0, 2.72, 0.13]}>
          <boxGeometry args={[4.42, 0.09, 0.03]} />
          <meshStandardMaterial color="#E11D48" emissive="#E11D48" emissiveIntensity={0.4} roughness={0.35} />
        </mesh>
        {[-2.45, -2.63, -2.81, 2.45, 2.63, 2.81].map((sx, idx) => (
          <mesh key={idx} position={[sx, 1.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.09, 3.0, 0.14]} />
            <meshStandardMaterial color="#C89664" roughness={0.62} />
          </mesh>
        ))}
        {logoTex && (
          <mesh position={[0, 1.82, 0.135]}>
            <planeGeometry args={[2.55, 0.92]} />
            <meshStandardMaterial
              map={logoTex}
              transparent
              roughness={0.25}
              metalness={0.1}
              emissive="#FFFFFF"
              emissiveMap={logoTex}
              emissiveIntensity={0.35}
            />
          </mesh>
        )}
        <mesh position={[0, 1.18, 0.13]}>
          <boxGeometry args={[1.6, 0.035, 0.02]} />
          <meshStandardMaterial color="#F59E0B" emissive="#F59E0B" emissiveIntensity={0.9} />
        </mesh>
      </group>

      {/* 3. Sculptural Fluted-Oak & White-Marble Reception Desk with ONLY the "X" Mark in Front */}
      <group position={[-6.8, 0, 3.15]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 1.04, 0.88]} />
          <meshStandardMaterial color="#C6915E" roughness={0.58} />
        </mesh>
        {Array.from({ length: 19 }).map((_, i) => (
          <mesh key={i} position={[-1.53 + i * 0.17, 0.52, 0.455]}>
            <boxGeometry args={[0.06, 0.96, 0.03]} />
            <meshStandardMaterial color="#B57E4C" roughness={0.62} />
          </mesh>
        ))}

        {/* Front Center Plaque displaying ONLY the sculpted X3M "X" emblem */}
        <group position={[0, 0.54, 0.482]}>
          <mesh castShadow>
            <boxGeometry args={[0.74, 0.74, 0.028]} />
            <meshStandardMaterial color="#141820" roughness={0.32} metalness={0.45} />
          </mesh>
          {xMarkTex && (
            <mesh position={[0, 0, 0.018]}>
              <planeGeometry args={[0.56, 0.56]} />
              <meshStandardMaterial
                map={xMarkTex}
                transparent
                alphaTest={0.05}
                roughness={0.25}
                emissive="#FFFFFF"
                emissiveMap={xMarkTex}
                emissiveIntensity={0.25}
              />
            </mesh>
          )}
        </group>

        {/* White honed marble transaction counter */}
        <mesh position={[0, 1.07, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[3.56, 0.07, 0.98]} />
          <meshStandardMaterial color="#F8F7F4" roughness={0.22} metalness={0.05} />
        </mesh>
        <mesh position={[0, 0.04, 0]}>
          <boxGeometry args={[3.28, 0.08, 0.78]} />
          <meshStandardMaterial color="#A87243" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.09, 0.42]}>
          <boxGeometry args={[3.22, 0.025, 0.02]} />
          <meshStandardMaterial color="#E11D48" emissive="#E11D48" emissiveIntensity={0.95} />
        </mesh>

        {/* Receptionist monitor, brass desk lamp & welcome brochure stack */}
        <mesh position={[0.45, 1.28, -0.15]} castShadow>
          <boxGeometry args={[0.56, 0.34, 0.025]} />
          <meshStandardMaterial color="#181C24" roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[0.45, 1.28, -0.165]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.52, 0.3]} />
          <meshStandardMaterial
            map={receptionScreenTex ?? undefined}
            emissive="#FFFFFF"
            emissiveMap={receptionScreenTex ?? undefined}
            emissiveIntensity={0.35}
          />
        </mesh>
        <mesh position={[-1.18, 1.12, 0.12]}>
          <cylinderGeometry args={[0.09, 0.1, 0.03, 14]} />
          <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[-1.18, 1.32, 0.12]}>
          <cylinderGeometry args={[0.014, 0.014, 0.38, 8]} />
          <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[-1.18, 1.5, 0.12]}>
          <coneGeometry args={[0.14, 0.14, 16]} />
          <meshStandardMaterial color="#1F242D" roughness={0.38} metalness={0.6} />
        </mesh>
        <mesh position={[-0.45, 1.12, 0.22]} rotation={[0, 0.15, 0]}>
          <boxGeometry args={[0.28, 0.03, 0.34]} />
          <meshStandardMaterial color="#E11D48" roughness={0.55} />
        </mesh>
        <mesh position={[-0.44, 1.15, 0.21]} rotation={[0, -0.08, 0]}>
          <boxGeometry args={[0.26, 0.025, 0.32]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.55} />
        </mesh>
        <ErgonomicChair position={[0.45, 0, -0.82]} rotation={[0, 0, 0]} accentHex="#252B36" />
      </group>

      {/* 4. Visitor Lounge */}
      <group position={[-6.8, 0, 6.45]}>
        <mesh position={[0, 0.01, 0]} receiveShadow>
          <boxGeometry args={[4.8, 0.02, 2.9]} />
          <meshStandardMaterial color="#EFECE6" roughness={0.95} />
        </mesh>
        <group
          position={[0, 0, 0.85]}
          rotation={[0, Math.PI, 0]}
          onClick={(e) => {
            if (e.delta > 10) return;
            e.stopPropagation();
            onSelectObject?.('reception_chair', [-6.8, 1.38, 7.3]);
          }}
        >
          <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.35, 0.2, 0.86]} />
            <meshStandardMaterial color="#B4532A" roughness={0.82} />
          </mesh>
          {[-0.72, 0, 0.72].map((cx, i) => (
            <mesh key={i} position={[cx, 0.41, 0.04]} castShadow receiveShadow>
              <boxGeometry args={[0.7, 0.14, 0.72]} />
              <meshStandardMaterial color="#C86336" roughness={0.86} />
            </mesh>
          ))}
          <mesh position={[0, 0.65, -0.33]} castShadow receiveShadow>
            <boxGeometry args={[2.35, 0.56, 0.2]} />
            <meshStandardMaterial color="#B4532A" roughness={0.84} />
          </mesh>
          {[-1.1, 1.1].map((ax, i) => (
            <mesh key={i} position={[ax, 0.48, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.16, 0.46, 0.86]} />
              <meshStandardMaterial color="#A34923" roughness={0.84} />
            </mesh>
          ))}
          <mesh position={[-0.82, 0.58, -0.16]} rotation={[0.15, 0.25, 0.12]}>
            <boxGeometry args={[0.34, 0.3, 0.12]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.9} />
          </mesh>
          <mesh position={[0.82, 0.58, -0.16]} rotation={[0.15, -0.22, -0.1]}>
            <boxGeometry args={[0.34, 0.3, 0.12]} />
            <meshStandardMaterial color="#1F2937" roughness={0.9} />
          </mesh>
        </group>

        <group position={[0, 0, -0.25]}>
          <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.62, 0.62, 0.045, 24]} />
            <meshStandardMaterial color="#6D482F" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.21, 0]}>
            <cylinderGeometry args={[0.18, 0.26, 0.42, 16]} />
            <meshStandardMaterial color="#1B1F27" roughness={0.45} metalness={0.5} />
          </mesh>
          <mesh position={[-0.14, 0.46, 0.08]} rotation={[0, 0.3, 0]}>
            <boxGeometry args={[0.34, 0.03, 0.26]} />
            <meshStandardMaterial color="#111827" roughness={0.5} />
          </mesh>
          <mesh position={[0.24, 0.48, -0.1]}>
            <cylinderGeometry args={[0.04, 0.032, 0.075, 10]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.2} />
          </mesh>
        </group>

      </group>

      <PottedPlant position={[-10.4, 0, 2.2]} scale={1.15} variant="fig" />
      <PottedPlant position={[-3.3, 0, 1.3]} scale={1.0} variant="monstera" />
      <PottedPlant position={[-9.9, 0, 7.6]} scale={0.95} variant="snake" />
      <ReceptionChristmasTree position={[-3.35, 0, 7.25]} />
      <PendantLight position={[-6.8, 3.2, 3.15]} length={3.2} accentHex="#F59E0B" />
    </group>
  );
}

/**
 * Festive animated Christmas Tree in Reception near the Visitor Sofa.
 */
function ReceptionChristmasTree({ position }: { position: [number, number, number] }) {
  const starRef = useRef<THREE.Mesh>(null);
  const lightRefs = useRef<Array<THREE.Mesh | null>>([]);

  const ornaments = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; color: string; phase: number }> = [];
    const palette = ['#EF4444', '#FBBF24', '#38BDF8', '#F8FAFC', '#F59E0B'];
    const tiers = [
      { y: 0.72, r: 0.56, count: 7 },
      { y: 1.18, r: 0.44, count: 6 },
      { y: 1.62, r: 0.31, count: 5 },
      { y: 2.02, r: 0.19, count: 4 }
    ];
    let idx = 0;
    tiers.forEach((tier, tIdx) => {
      for (let i = 0; i < tier.count; i++) {
        const angle = (i / tier.count) * Math.PI * 2 + tIdx * 0.45;
        items.push({
          pos: [Math.cos(angle) * tier.r, tier.y, Math.sin(angle) * tier.r],
          color: palette[idx % palette.length],
          phase: idx * 0.85
        });
        idx += 1;
      }
    });
    return items;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (starRef.current) {
      starRef.current.rotation.y = t * 0.9;
      const mat = starRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 1.0 + Math.sin(t * 2.8) * 0.35;
    }
    lightRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.65 + Math.sin(t * 3.2 + ornaments[i].phase) * 0.55;
    });
  });

  return (
    <group position={position}>
      {/* Festive Red & Gold Tree Base Skirt + Trunk */}
      <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.38, 0.44, 0.08, 20]} />
        <meshStandardMaterial color="#B91C1C" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.13, 0.46, 12]} />
        <meshStandardMaterial color="#5C3A21" roughness={0.85} />
      </mesh>

      {/* Four Tiered Evergreen Pine Cones */}
      <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.64, 0.72, 16]} />
        <meshStandardMaterial color="#14532D" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.24, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.5, 0.64, 16]} />
        <meshStandardMaterial color="#166534" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.66, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.36, 0.56, 16]} />
        <meshStandardMaterial color="#15803D" roughness={0.78} />
      </mesh>
      <mesh position={[0, 2.04, 0]} castShadow receiveShadow>
        <coneGeometry args={[0.22, 0.44, 16]} />
        <meshStandardMaterial color="#16A34A" roughness={0.76} />
      </mesh>

      {/* Glowing Golden Star Topper */}
      <mesh ref={starRef} position={[0, 2.34, 0]} castShadow>
        <octahedronGeometry args={[0.12, 0]} />
        <meshStandardMaterial
          color="#FDE047"
          emissive="#F59E0B"
          emissiveIntensity={1.1}
          roughness={0.2}
          metalness={0.5}
        />
      </mesh>
      <pointLight position={[0, 2.1, 0]} intensity={0.85} distance={4.5} decay={2} color="#FDE68A" />

      {/* Twinkling Ornaments & Fairy Lights */}
      {ornaments.map((orn, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            lightRefs.current[idx] = el;
          }}
          position={orn.pos}
        >
          <sphereGeometry args={[0.042, 10, 10]} />
          <meshStandardMaterial
            color={orn.color}
            emissive={orn.color}
            emissiveIntensity={0.85}
            roughness={0.25}
          />
        </mesh>
      ))}

      {/* Wrapped Gift Boxes under the Tree */}
      <group position={[-0.28, 0.14, 0.28]} rotation={[0, 0.35, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.22, 0.2, 0.22]} />
          <meshStandardMaterial color="#E11D48" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.23, 0.04, 0.04]} />
          <meshStandardMaterial color="#FBBF24" roughness={0.35} />
        </mesh>
      </group>
      <group position={[0.26, 0.11, 0.26]} rotation={[0, -0.4, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.18, 0.14, 0.18]} />
          <meshStandardMaterial color="#0284C7" roughness={0.5} />
        </mesh>
      </group>
      <group position={[0.05, 0.12, -0.32]} rotation={[0, 0.2, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.2, 0.16, 0.16]} />
          <meshStandardMaterial color="#F59E0B" roughness={0.45} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Connected Business Units (BU1, BU2, BU3) + Central Coffee & Brainstorm Hub.
 * Clean BU1/BU2/BU3 signposts (no subtitles), Road to Cannes award poster, & WE SPEAK AFRICA ethos wall.
 */
function BusinessUnitsAndHub({
  onSelectObject,
  snookerShotNonce = 0
}: {
  onSelectObject?: (obj: InteractiveObjectKey, pos: [number, number, number]) => void;
  snookerShotNonce?: number;
}) {
  const ethosTex = useMemo(() => createEthosWallTexture(), []);
  const oakFloorTex = useMemo(() => createOakFloorTexture(), []);
  const bu1DisplayTex = useMemo(
    () => createScreenTexture('BU1 · FLAGSHIP CAMPAIGN DECK', '#E11D48', 'deck'),
    []
  );
  const bu2PitchTex = useMemo(
    () => createScreenTexture('BU2 · FINTECH GROWTH PITCH', '#F59E0B', 'analytics'),
    []
  );

  useEffect(
    () => () => {
      ethosTex?.dispose();
      oakFloorTex?.dispose();
      bu1DisplayTex?.dispose();
      bu2PitchTex?.dispose();
    },
    [ethosTex, oakFloorTex, bu1DisplayTex, bu2PitchTex]
  );

  return (
    <group>
      {/* BU1 — BACK-LEFT QUADRANT */}
      <group position={[-6.8, 0, -4.8]}>
        <WorkstationDesk position={[-1.0, 0, -1.05]} rotation={[0, 0, 0]} accentHex="#E11D48" screenTitle="BU1 · COPY DECK" screenVariant="deck" chairColor="#2B2329" />
        <WorkstationDesk position={[1.0, 0, -1.05]} rotation={[0, 0, 0]} accentHex="#E11D48" screenTitle="BU1 · ART BOARD" screenVariant="moodboard" chairColor="#2B2329" />
        <WorkstationDesk position={[-1.0, 0, 1.05]} rotation={[0, Math.PI, 0]} accentHex="#E11D48" screenTitle="BU1 · INSIGHTS" screenVariant="analytics" chairColor="#2B2329" />
        <WorkstationDesk position={[1.0, 0, 1.05]} rotation={[0, Math.PI, 0]} accentHex="#E11D48" screenTitle="BU1 · BRIEF" screenVariant="deck" chairColor="#2B2329" />

        <ZoneSign position={[0, 2.85, -3.95]} code="BU1" accentHex="#E11D48" />
        <PendantLight position={[0, 3.15, 0]} length={3.4} accentHex="#FFF3D6" />
        <PlanterDivider position={[3.25, 0, 0]} rotation={[0, Math.PI / 2, 0]} length={3.6} />
      </group>

      {/* BU1 Back Wall Presentation Screen + Posters (incl. Road to Cannes w/ Cannes Lion Emblem) */}
      <group position={[-6.8, 1.75, -8.82]}>
        <mesh castShadow>
          <boxGeometry args={[2.15, 1.24, 0.06]} />
          <meshStandardMaterial color="#141820" roughness={0.35} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[2.04, 1.14]} />
          <meshStandardMaterial
            map={bu1DisplayTex ?? undefined}
            emissive="#FFFFFF"
            emissiveMap={bu1DisplayTex ?? undefined}
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>
      <FramedPoster
        position={[-9.6, 1.9, -8.83]}
        headline={'BOLD\nIDEAS'}
        subline="Creative Craft"
        bgHex="#1C1917"
        accentHex="#E11D48"
        shape="burst"
      />
      <FramedPoster
        position={[-4.0, 1.9, -8.83]}
        headline={'ROAD TO\nCANNES'}
        subline="Cannes Lions"
        bgHex="#111318"
        accentHex="#F59E0B"
        shape="cannes"
      />

      {/* BU2 — BACK-RIGHT QUADRANT */}
      <group position={[5.8, 0, -4.8]}>
        <WorkstationDesk position={[-1.9, 0, -1.05]} rotation={[0, 0, 0]} accentHex="#F59E0B" screenTitle="BU2 · STRATEGY" screenVariant="analytics" chairColor="#2A261E" />
        <WorkstationDesk position={[0.1, 0, -1.05]} rotation={[0, 0, 0]} accentHex="#F59E0B" screenTitle="BU2 · PITCH" screenVariant="deck" chairColor="#2A261E" />
        <WorkstationDesk position={[-1.9, 0, 1.05]} rotation={[0, Math.PI, 0]} accentHex="#F59E0B" screenTitle="BU2 · MEDIA" screenVariant="moodboard" chairColor="#2A261E" />
        <WorkstationDesk position={[0.1, 0, 1.05]} rotation={[0, Math.PI, 0]} accentHex="#F59E0B" screenTitle="BU2 · ACCOUNT" screenVariant="analytics" chairColor="#2A261E" />

        <group position={[3.15, 0, -0.3]}>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.92, 0.92, 0.05, 24]} />
            <meshStandardMaterial color="#D6AF83" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.37, 0]}>
            <cylinderGeometry args={[0.09, 0.24, 0.74, 14]} />
            <meshStandardMaterial color="#1B1F27" roughness={0.42} metalness={0.68} />
          </mesh>
          {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((ang, i) => (
            <ErgonomicChair
              key={i}
              position={[Math.cos(ang) * 1.12, 0, Math.sin(ang) * 1.12]}
              rotation={[0, -ang - Math.PI / 2, 0]}
              accentHex="#3B2F1E"
            />
          ))}
        </group>

        <ZoneSign position={[-0.6, 2.85, -3.95]} code="BU2" accentHex="#F59E0B" />
        <PendantLight position={[-0.9, 3.15, 0]} length={3.4} accentHex="#FFF3D6" />
        <PlanterDivider position={[0.6, 0, 3.25]} rotation={[0, 0, 0]} length={4.2} />
      </group>

      <group position={[8.6, 1.85, -8.82]}>
        <mesh castShadow>
          <boxGeometry args={[2.15, 1.24, 0.06]} />
          <meshStandardMaterial color="#141820" roughness={0.35} metalness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[2.04, 1.14]} />
          <meshStandardMaterial
            map={bu2PitchTex ?? undefined}
            emissive="#FFFFFF"
            emissiveMap={bu2PitchTex ?? undefined}
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>
      <FramedPoster
        position={[2.5, 1.9, -8.83]}
        headline={'THINK\nFORWARD'}
        subline="Strategy Lab"
        bgHex="#1E293B"
        accentHex="#F59E0B"
        shape="blocks"
      />

      {/* BU3 — FRONT-RIGHT QUADRANT */}
      <group position={[5.8, 0, 3.6]}>
        <WorkstationDesk position={[-1.5, 0, -1.05]} rotation={[0, 0, 0]} accentHex="#0EA5E9" screenTitle="BU3 · SOCIAL" screenVariant="analytics" chairColor="#1E2B36" />
        <WorkstationDesk position={[0.5, 0, -1.05]} rotation={[0, 0, 0]} accentHex="#0EA5E9" screenTitle="BU3 · SOCIAL TEAM" screenVariant="moodboard" chairColor="#1E2B36" />
        <WorkstationDesk position={[-1.5, 0, 1.05]} rotation={[0, Math.PI, 0]} accentHex="#0EA5E9" screenTitle="BU3 · DIGITAL" screenVariant="analytics" chairColor="#1E2B36" />
        <WorkstationDesk position={[0.5, 0, 1.05]} rotation={[0, Math.PI, 0]} accentHex="#0EA5E9" screenTitle="BU3 · CONTENT" screenVariant="deck" chairColor="#1E2B36" />

        <group position={[3.2, 0, 0.35]} rotation={[0, -0.5, 0]}>
          <mesh position={[0, 0.88, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.025, 1.75, 8]} />
            <meshStandardMaterial color="#181C24" metalness={0.75} roughness={0.35} />
          </mesh>
          {[0, 2.09, 4.18].map((a, i) => (
            <mesh key={i} position={[Math.cos(a) * 0.2, 0.14, Math.sin(a) * 0.2]} rotation={[Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6]}>
              <cylinderGeometry args={[0.014, 0.014, 0.48, 6]} />
              <meshStandardMaterial color="#181C24" metalness={0.75} roughness={0.35} />
            </mesh>
          ))}
          <mesh position={[0, 1.85, 0]}>
            <torusGeometry args={[0.24, 0.026, 10, 24]} />
            <meshStandardMaterial color="#FFFFFF" emissive="#E0F2FE" emissiveIntensity={1.2} />
          </mesh>
        </group>

        <group position={[-3.35, 0, 0]}>
          <mesh position={[0, 1.15, 0]} castShadow>
            <boxGeometry args={[0.08, 2.3, 0.08]} />
            <meshStandardMaterial color="#181C24" metalness={0.7} roughness={0.35} />
          </mesh>
          <ZoneSign position={[0, 2.05, 0]} rotation={[0, Math.PI / 2, 0]} code="BU3" accentHex="#0EA5E9" />
        </group>
        <PendantLight position={[-0.5, 3.15, 0]} length={3.4} accentHex="#E0F2FE" />
      </group>

      {/* =====================================================================
          BU4 — SIDE BREAK-AWAY PAVILION FROM BU3 WITH SHORT STAIRS & LEAD-IN ROAD
          ===================================================================== */}
      <group position={[6.2, 0, 15.6]}>
        {/* Elevated Concrete Plinth Base (y = 0 .. 0.48) */}
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <boxGeometry args={[7.4, 0.48, 6.6]} />
          <meshStandardMaterial color="#1E232D" roughness={0.75} />
        </mesh>

        {/* Warm Oak Floor atop Plinth (y = 0.485) */}
        <mesh position={[0, 0.485, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[7.0, 6.2]} />
          <meshStandardMaterial map={oakFloorTex ?? undefined} roughness={0.62} metalness={0.04} />
        </mesh>

        {/* Short Wide Entry Stairs on North Side (connecting BU3 lead-in road -> BU4 threshold) */}
        <group position={[0, 0, -3.7]}>
          {/* Step 1 (lowest) */}
          <mesh position={[0, 0.08, -0.42]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 0.16, 0.34]} />
            <meshStandardMaterial color="#D6CEC0" roughness={0.8} />
          </mesh>
          {/* Step 2 (middle) */}
          <mesh position={[0, 0.16, -0.1]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 0.32, 0.34]} />
            <meshStandardMaterial color="#CFC6B7" roughness={0.8} />
          </mesh>
          {/* Step 3 / Threshold Landing */}
          <mesh position={[0, 0.24, 0.22]} castShadow receiveShadow>
            <boxGeometry args={[2.4, 0.48, 0.32]} />
            <meshStandardMaterial color="#C8BEB0" roughness={0.78} />
          </mesh>
          {/* Sleek Charcoal Stair Handrails */}
          {[-1.12, 1.12].map((rx, idx) => (
            <mesh key={idx} position={[rx, 0.62, -0.1]} rotation={[-0.38, 0, 0]} castShadow>
              <boxGeometry args={[0.045, 0.045, 1.05]} />
              <meshStandardMaterial color="#181C24" metalness={0.75} roughness={0.3} />
            </mesh>
          ))}
        </group>

        {/* Annex East Wall with matching X3M Charcoal Fascia + Crimson Ribbon (open West & South for clear view) */}
        <group position={[3.52, 2.28, 0]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[0.22, 3.6, 6.5]} />
            <meshStandardMaterial color="#F3EFE8" roughness={0.85} />
          </mesh>
          <mesh position={[-0.13, 1.45, 0]}>
            <boxGeometry args={[0.04, 0.62, 6.4]} />
            <meshStandardMaterial color="#181C24" roughness={0.45} metalness={0.25} />
          </mesh>
          <mesh position={[-0.15, 1.1, 0]}>
            <boxGeometry args={[0.04, 0.09, 6.4]} />
            <meshStandardMaterial color="#E11D48" roughness={0.38} />
          </mesh>
        </group>

        {/* BU4 Interior Workstations (elevated cleanly on y = 0.48) */}
        <group position={[-0.2, 0.48, 0.1]}>
          <WorkstationDesk position={[-1.0, 0, -1.0]} rotation={[0, 0, 0]} accentHex="#10B981" screenTitle="BU4 · ACTIVATION" screenVariant="moodboard" chairColor="#1E2B26" />
          <WorkstationDesk position={[1.0, 0, -1.0]} rotation={[0, 0, 0]} accentHex="#10B981" screenTitle="BU4 · EVENTS" screenVariant="deck" chairColor="#1E2B26" />
          <WorkstationDesk position={[-1.0, 0, 1.05]} rotation={[0, Math.PI, 0]} accentHex="#10B981" screenTitle="BU4 · BRAND EXP" screenVariant="analytics" chairColor="#1E2B26" />
          <WorkstationDesk position={[1.0, 0, 1.05]} rotation={[0, Math.PI, 0]} accentHex="#10B981" screenTitle="BU4 · GROWTH" screenVariant="deck" chairColor="#1E2B26" />
        </group>

        <ZoneSign position={[3.35, 3.05, 0.6]} rotation={[0, -Math.PI / 2, 0]} code="BU4" accentHex="#10B981" />
        <FramedPoster
          position={[3.36, 2.15, -1.8]}
          rotation={[0, -Math.PI / 2, 0]}
          headline={'BREAK\nNEW GROUND'}
          subline="Experiential"
          bgHex="#18181B"
          accentHex="#10B981"
          shape="burst"
        />
        <PendantLight position={[-0.2, 3.5, 0.1]} length={2.8} accentHex="#D1FAE5" />
        <PottedPlant position={[2.6, 0.48, -2.4]} scale={0.95} variant="monstera" />
        <PottedPlant position={[2.6, 0.48, 2.4]} scale={0.95} variant="snake" />
      </group>

      {/* SNOOKER TABLE BETWEEN BU1 & BU2 */}
      <group
        onClick={(e) => {
          if (e.delta > 10) return;
          e.stopPropagation();
          onSelectObject?.('snooker', [-0.6, 1.68, -4.4]);
        }}
      >
        <SnookerTable position={[-0.6, 0, -4.4]} shotNonce={snookerShotNonce} />
      </group>

      {/* WATER DISPENSER NEAR BU3 AT THE EDGE OF THE RECEPTION/CIRCULATION FLOOR */}
      <group
        onClick={(e) => {
          if (e.delta > 10) return;
          e.stopPropagation();
          onSelectObject?.('dispenser', [1.28, 1.98, 4.9]);
        }}
      >
        <WaterDispenser position={[1.28, 0, 4.9]} rotation={[0, -Math.PI / 2, 0]} />
      </group>

      {/* Central Back-Wall X3M Ethos Graphic: "WE SPEAK AFRICA" */}
      <group position={[-0.6, 2.05, -8.82]}>
        <mesh castShadow>
          <boxGeometry args={[3.5, 1.2, 0.06]} />
          <meshStandardMaterial color="#141820" roughness={0.4} metalness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[3.42, 1.12]} />
          <meshStandardMaterial map={ethosTex ?? undefined} roughness={0.45} />
        </mesh>
      </group>

      <PottedPlant position={[-10.8, 0, -7.8]} scale={1.1} variant="fig" />
      <PottedPlant position={[10.4, 0, -7.8]} scale={1.15} variant="monstera" />
      <PottedPlant position={[10.4, 0, 7.1]} scale={1.0} variant="fig" />
      <PottedPlant position={[1.4, 0, 6.8]} scale={0.95} variant="snake" />
    </group>
  );
}

/**
 * Architectural Shell with ZERO corner overlap / z-fighting (eliminates BU1 upper-left flicker).
 */
function OfficeArchitecture() {
  const oakTex = useMemo(() => createOakFloorTexture(), []);
  const terrazzoTex = useMemo(() => createTerrazzoTexture(), []);

  useEffect(
    () => () => {
      oakTex?.dispose();
      terrazzoTex?.dispose();
    },
    [oakTex, terrazzoTex]
  );

  return (
    <group>
      {/* Architectural plinth slab cleanly below y=0 */}
      <mesh position={[0, -0.26, 0]} receiveShadow>
        <boxGeometry args={[24.4, 0.44, 18.4]} />
        <meshStandardMaterial color="#181C24" roughness={0.75} />
      </mesh>

      {/* Main Warm Oak Studio Floor */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[24, 18]} />
        <meshStandardMaterial map={oakTex ?? undefined} roughness={0.62} metalness={0.04} />
      </mesh>

      {/* Honed Terrazzo Reception & Circulation Runner */}
      <mesh position={[-6.8, 0.012, 4.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[10.2, 8.6]} />
        <meshStandardMaterial map={terrazzoTex ?? undefined} roughness={0.42} metalness={0.06} />
      </mesh>
      <mesh position={[-0.6, 0.012, 0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.2, 17.4]} />
        <meshStandardMaterial map={terrazzoTex ?? undefined} roughness={0.42} metalness={0.06} />
      </mesh>

      {/* Back Wall (z = -9, spans x: -12.13 .. +12.13 cleanly) */}
      <group position={[0, 2.1, -9]}>
        <mesh receiveShadow castShadow>
          <boxGeometry args={[24.26, 4.2, 0.26]} />
          <meshStandardMaterial color="#F3EFE8" roughness={0.85} />
        </mesh>
        {/* Top Charcoal Fascia + Crimson Ribbon starting inside Left Wall (-11.86 .. +12.12) */}
        <mesh position={[0.13, 1.72, 0.16]}>
          <boxGeometry args={[23.98, 0.72, 0.04]} />
          <meshStandardMaterial color="#181C24" roughness={0.48} metalness={0.25} />
        </mesh>
        <mesh position={[0.13, 1.32, 0.18]}>
          <boxGeometry args={[23.98, 0.1, 0.04]} />
          <meshStandardMaterial color="#E11D48" roughness={0.38} />
        </mesh>
        <mesh position={[0.13, -2.02, 0.15]}>
          <boxGeometry args={[23.98, 0.16, 0.04]} />
          <meshStandardMaterial color="#1E232D" roughness={0.55} />
        </mesh>
      </group>

      {/* Left Wall (x = -12): cleanly partitioned bays with ZERO overlapping boxes at BU1 upper-left */}
      <group position={[-12, 2.1, 0]}>
        {/* 1. Rear solid wall bay: z = -8.87 .. -3.20 (length 5.67, centered z = -6.035) */}
        <mesh position={[0, 0, -6.035]} receiveShadow castShadow>
          <boxGeometry args={[0.26, 4.2, 5.67]} />
          <meshStandardMaterial color="#F3EFE8" roughness={0.85} />
        </mesh>

        {/* 2. Top Fascia & Crimson Ribbon for rear bay (z: -8.87 .. -3.20) */}
        <mesh position={[0.16, 1.72, -6.035]}>
          <boxGeometry args={[0.04, 0.72, 5.67]} />
          <meshStandardMaterial color="#181C24" roughness={0.48} metalness={0.25} />
        </mesh>
        <mesh position={[0.18, 1.32, -6.035]}>
          <boxGeometry args={[0.04, 0.1, 5.67]} />
          <meshStandardMaterial color="#E11D48" roughness={0.38} />
        </mesh>

        {/* 3. Window Bay + Entrance Header: z = -3.20 .. +9.00 (length 12.20, centered z = +2.90) */}
        <mesh position={[0, 1.65, 2.9]} castShadow>
          <boxGeometry args={[0.26, 0.9, 12.2]} />
          <meshStandardMaterial color="#181C24" roughness={0.48} metalness={0.25} />
        </mesh>
        <mesh position={[0.18, 1.32, 2.9]}>
          <boxGeometry args={[0.04, 0.1, 12.2]} />
          <meshStandardMaterial color="#E11D48" roughness={0.38} />
        </mesh>

        {/* 4. Window Sill (z: -3.20 .. +3.60, length 6.80, centered z = +0.20) */}
        <mesh position={[0, -1.72, 0.2]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 0.76, 6.8]} />
          <meshStandardMaterial color="#F3EFE8" roughness={0.85} />
        </mesh>

        {/* 5. Front-Left End Pier after glass doors (z: +7.10 .. +9.00, length 1.90, centered z = +8.05) */}
        <mesh position={[0, -0.45, 8.05]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 3.3, 1.9]} />
          <meshStandardMaterial color="#181C24" roughness={0.48} metalness={0.25} />
        </mesh>

        {/* Sunlit Glazed Window Bay (z: -3.20 .. +3.60) */}
        <mesh position={[0, -0.07, 0.2]}>
          <boxGeometry args={[0.05, 2.54, 6.8]} />
          <meshPhysicalMaterial
            color="#FFF7E6"
            transparent
            opacity={0.22}
            roughness={0.08}
            metalness={0.05}
            emissive="#FFE8C2"
            emissiveIntensity={0.2}
          />
        </mesh>
        {[-3.2, -1.5, 0.2, 1.9, 3.6].map((wz, i) => (
          <mesh key={i} position={[0, -0.07, wz]}>
            <boxGeometry args={[0.12, 2.58, 0.08]} />
            <meshStandardMaterial color="#181C24" roughness={0.4} metalness={0.7} />
          </mesh>
        ))}

        {/* Framed Creative Poster on Left Rear Wall */}
        <FramedPoster
          position={[0.17, -0.15, -6.0]}
          rotation={[0, Math.PI / 2, 0]}
          headline={'AFRICA\nTO CANNES'}
          subline="X3M Studio"
          bgHex="#18181B"
          accentHex="#F59E0B"
          shape="stripes"
        />
      </group>
    </group>
  );
}

export interface OfficeCareerHistoryItem {
  id: string;
  eventType: string;
  roleTitleSnapshot: string;
  unitNameSnapshot: string;
  salarySnapshot: number;
  effectiveGameDay: number;
  notes: string | null;
}

export interface X3MOfficeSceneProps {
  playerName?: string;
  jobTitle?: string;
  trackName?: string;
  gradeLevel?: string;
  unitCode?: string;
  unitName?: string;
  salary?: number;
  employmentStatus?: string;
  performanceScore?: number;
  hiredGameDay?: number;
  walletBalance?: number;
  careerHistories?: OfficeCareerHistoryItem[];
  initialNotifications?: NotificationItemDTO[];
  initialArrive?: boolean;
  hasEmployeeRecord?: boolean;
  appearance?: OfficeCharacterAppearance;
}

export function X3MOfficeScene({
  playerName,
  jobTitle,
  trackName,
  gradeLevel,
  unitCode,
  unitName,
  salary,
  employmentStatus,
  performanceScore,
  hiredGameDay = 1,
  walletBalance,
  careerHistories = [],
  initialNotifications = [],
  initialArrive = false,
  hasEmployeeRecord = false,
  appearance
}: X3MOfficeSceneProps) {
  const [mounted, setMounted] = useState(false);
  const [shouldWalkIn, setShouldWalkIn] = useState(initialArrive);
  const [walkKey, setWalkKey] = useState(0);
  const [preset, setPreset] = useState<CameraPresetKey>(initialArrive ? 'entrance' : 'overview');
  const [cameraMoveNonce, setCameraMoveNonce] = useState(0);
  const [mobileAreaMenuOpen, setMobileAreaMenuOpen] = useState(false);
  const [careerDrawerOpen, setCareerDrawerOpen] = useState(false);
  const [activeEvent, setActiveEvent] = useState<AgencyEncounter | null>(null);
  const [charPopupPos, setCharPopupPos] = useState<[number, number, number]>([0, 2.05, 0]);
  const [cdWalkingActive, setCdWalkingActive] = useState(false);
  const [ceoWalkingActive, setCeoWalkingActive] = useState(false);
  const [ceoAnchorPos, setCeoAnchorPos] = useState<[number, number, number]>([0, 0, 0]);
  const [tgitGatheringActive, setTgitGatheringActive] = useState(false);
  const [buAlignmentUnit, setBuAlignmentUnit] = useState<'BU1' | 'BU2' | 'BU3' | 'BU4' | null>(null);
  const [nearAssignedSeat, setNearAssignedSeat] = useState(!initialArrive);
  const [seatDockAutoHidden, setSeatDockAutoHidden] = useState(false);
  const [incomingNotification, setIncomingNotification] = useState<NotificationItemDTO | null>(null);
  const [mealOnDesk, setMealOnDesk] = useState<'breakfast' | 'lunch_home' | 'lunch_chowdeck' | null>(null);
  const [chowdeckArrived, setChowdeckArrived] = useState(false);
  const [isFirstBUArrival, setIsFirstBUArrival] = useState(false);
  const [snookerShotNonce, setSnookerShotNonce] = useState(0);
  const [liveClockLabel, setLiveClockLabel] = useState<string>(() => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const dayName = days[(Math.max(1, hiredGameDay) - 1) % 7];
    return `${dayName} · 08:00 AM`;
  });
  const [liveWalletBalance, setLiveWalletBalance] = useState<number | undefined>(walletBalance);
  const [livePerformanceScore, setLivePerformanceScore] = useState<number | undefined>(performanceScore);
  const [liveMandatoryPendingCount, setLiveMandatoryPendingCount] = useState<number | null>(null);
  const [officeEngagementScore, setOfficeEngagementScore] = useState<number>(() => {
    if (typeof window === 'undefined') return 75;
    try {
      const saved = Number(window.localStorage.getItem('x3m_office_engagement_v1'));
      if (Number.isFinite(saved) && saved >= 0 && saved <= 100) return Math.round(saved);
    } catch { }
    return 75;
  });

  const adjustOfficeEngagement = useCallback(
    (delta: number) => {
      setOfficeEngagementScore((prev) => {
        const next = Math.max(0, Math.min(100, Math.round(prev + delta)));
        try {
          window.localStorage.setItem('x3m_office_engagement_v1', String(next));
        } catch { }
        return next;
      });
      if (hasEmployeeRecord) {
        fetch('/api/hr/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'adjust_engagement', delta: Math.round(delta) })
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (typeof data?.hrState?.officeEngagementScore === 'number') {
              setOfficeEngagementScore(data.hrState.officeEngagementScore);
            }
          })
          .catch(() => { });
      }
    },
    [hasEmployeeRecord]
  );
  const [attributes, setAttributes] = useState<PlayerAttributes>(DEFAULT_PLAYER_ATTRIBUTES);
  const [attributesHydrated, setAttributesHydrated] = useState(false);
  const [moveCommand, setMoveCommand] = useState<MoveCommand | null>(null);
  const [destMarker, setDestMarker] = useState<{ pos: THREE.Vector3; active: boolean } | null>(null);
  const [seatedState, setSeatedState] = useState<{
    mode: 'sitting' | 'typing' | 'resting';
    seatPos: [number, number, number];
    seatRotY: number;
    standPos: [number, number, number];
  } | null>(null);
  const [audioMuted, setAudioMuted] = useState(false);
  const [rewardBurst, setRewardBurst] = useState<RewardBurstEvent | null>(null);
  const [walletPulse, setWalletPulse] = useState<'credit' | 'debit' | null>(null);
  const [wellnessModalAction, setWellnessModalAction] = useState<WellnessActionKey | null>(null);
  const [walkLoadingProgress, setWalkLoadingProgress] = useState<number | null>(null);
  const [walkCompleteModalOpen, setWalkCompleteModalOpen] = useState(false);
  const [currentGameDay, setCurrentGameDay] = useState<number>(hiredGameDay);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [leavePromptOpen, setLeavePromptOpen] = useState(false);
  const [promotionModalOpen, setPromotionModalOpen] = useState(false);
  const [lifestyleOpen, setLifestyleOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [walletLedgerOpen, setWalletLedgerOpen] = useState(false);
  const [walletLedgerLoading, setWalletLedgerLoading] = useState(false);
  const [walletTransactions, setWalletTransactions] = useState<WalletTransactionDTO[]>([]);
  const [walletAssetValue, setWalletAssetValue] = useState(0);
  const [walletNetWorth, setWalletNetWorth] = useState(walletBalance ?? 0);
  const [collectionFocusId, setCollectionFocusId] = useState<string | null>(null);
  const [equippedLifestyle, setEquippedLifestyle] = useState<EquippedLifestyleState>({});
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem('x3m_lifestyle_equipped_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setEquippedLifestyle(parsed as EquippedLifestyleState);
        }
      }
    } catch {
      // Ignore malformed stored records
    }
  }, []);
  const [rightControlsWidth, setRightControlsWidth] = useState<number | undefined>(undefined);
  const rightControlsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = rightControlsRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const syncWidth = () => setRightControlsWidth(Math.round(el.getBoundingClientRect().width));
    syncWidth();
    const ro = new ResizeObserver(syncWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [ownedLifestyleIds, setOwnedLifestyleIds] = useState<string[]>([]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem('x3m_lifestyle_owned_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setOwnedLifestyleIds(parsed.filter((id): id is string => typeof id === 'string'));
        }
      }
    } catch {
      // Ignore malformed stored records
    }
  }, []);
  const [careerHistoryOpen, setCareerHistoryOpen] = useState(false);
  const [attendanceLogOpen, setAttendanceLogOpen] = useState(false);
  const [hrRecordsOpen, setHrRecordsOpen] = useState(false);
  const [hrRecords, setHrRecords] = useState<
    Array<{
      id: string;
      actionType: string;
      severity: number;
      reason: string;
      status: string;
      issuedAt: string;
    }>
  >([]);
  const [attendanceRecords, setAttendanceRecords] = useState<
    Array<{
      dayKey: string;
      dayName: string;
      gameDay: number;
      checkedInAt: string;
      status: 'On Time' | 'Late' | 'Missed' | 'Weekend Shift' | 'Weekend Visit';
      recordedAtIso: string;
    }>
  >([]);
  const attendanceRecordsRef = useRef(attendanceRecords);
  useEffect(() => {
    attendanceRecordsRef.current = attendanceRecords;
  }, [attendanceRecords]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem('x3m_attendance_records_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setAttendanceRecords(parsed);
        }
      }
    } catch {
      // Ignore malformed stored records
    }
  }, []);
  const [liveJobTitle, setLiveJobTitle] = useState<string | undefined>(jobTitle);
  const [liveGradeLevel, setLiveGradeLevel] = useState<string | undefined>(gradeLevel);
  const [liveSalary, setLiveSalary] = useState<number | undefined>(salary);
  const [liveCareerHistories, setLiveCareerHistories] =
    useState<OfficeCareerHistoryItem[]>(careerHistories);
  const [careerEligibility, setCareerEligibility] = useState<CareerEligibilityDTO | null>(null);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);
  const [lastLeaveCycle, setLastLeaveCycle] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    return parseInt(window.localStorage.getItem('x3m_last_leave_cycle_60') || '0', 10) || 0;
  });
  const [activeLeave, setActiveLeave] = useState<{
    startDay: number;
    endDay: number;
    days: 2 | 5 | 7;
    leaveType: string;
    voluntaryOfficeDay?: number | null;
  } | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem('x3m_active_leave_v1');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed.startDay === 'number' &&
        typeof parsed.endDay === 'number' &&
        typeof parsed.days === 'number'
      ) {
        return parsed;
      }
    } catch {
      // Ignore malformed stored leave state
    }
    return null;
  });
  const rewardBurstTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const outdoorWalkIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const deskBreakTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const snookerFollowupTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const brainstormReminderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const brainstormMissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reviewMissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const brainstormPenalizedRef = useRef(false);
  const reviewPenalizedRef = useRef(false);
  const activeDryRunMetaRef = useRef<{ brand: string; sessionKind: 'presentation' | 'pitch' }>({
    brand: 'FCMB',
    sessionKind: 'pitch'
  });
  const leaveNotifiedCycleRef = useRef<number>(0);
  const [dockContext, setDockContext] = useState<DockContextKey | null>(null);
  const [dockReaction, setDockReaction] = useState<string | null>(null);
  const [activeObjectPopup, setActiveObjectPopup] = useState<{
    key: InteractiveObjectKey;
    pos: [number, number, number];
  } | null>(null);
  const [activeProp, setActiveProp] = useState<
    'water' | 'coffee' | 'snooker' | 'phone' | 'eating' | 'chowdeck_bag' | null
  >(null);
  const [colleagueSpeech, setColleagueSpeech] = useState<{
    npc: ColleagueNPCConfig;
    turns: DialogueTurn[];
    step: number;
    showReturnToSeat?: boolean;
    isBuAlignmentHuddle?: boolean;
  } | null>(null);
  const [passingGreeting, setPassingGreeting] = useState<{
    npcId: string;
    playerLine: string;
    npcLine: string;
  } | null>(null);
  const [showMoveTip, setShowMoveTip] = useState(false);
  const [moveTipText, setMoveTipText] = useState(
    'Tap any floor spot, desk, or area to walk there — or steer with the joystick & arrow keys.'
  );
  const [followPlayer, setFollowPlayer] = useState(false);

  const assignedDesk = useMemo(() => getAssignedDeskInfo(unitCode), [unitCode]);
  const controlsRef = useRef<any>(null);
  const doorOpenRef = useRef(0);
  const enteredBuildingRef = useRef(false);
  const shouldWalkInRef = useRef(initialArrive);
  const mobileAreaMenuRef = useRef<HTMLDivElement>(null);
  const playerPosRef = useRef(new THREE.Vector3(3.0, 0, -4.6));
  const joystickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const moveSeqRef = useRef(0);
  const pendingZoneRef = useRef<OfficeZoneKey | null>(null);
  const pendingActionRef = useRef<string | null>(null);
  const firstBUArrivalDoneRef = useRef(false);
  const colleagueSpeechRef = useRef(false);
  const npcProximityCooldownRef = useRef<Record<string, number>>({});
  const weekendNpcCooldownUntilRef = useRef<Record<string, number>>({});
  const weekendFirstPassTriggeredRef = useRef<boolean>(false);
  const moveTipShownRef = useRef(false);
  const moveTipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dockReactionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const actionPropTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const passingGreetingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cdWalkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ceoWalkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tgitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buAlignmentTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seatDockHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chowdeckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chowdeckDeferCountRef = useRef<number>(0);
  const nearAssignedSeatRef = useRef(!initialArrive);
  const gameClockRef = useRef<{
    dayKey: string;
    dayName: string;
    gameDay: number;
    hour: number;
    minute: number;
    isWeekend: boolean;
  }>({
    dayKey: `Day ${hiredGameDay}`,
    dayName: 'Wednesday',
    gameDay: hiredGameDay,
    hour: 8,
    minute: 0,
    isWeekend: false
  });
  const workdayLedgersRef = useRef<Record<string, WorkdayEnergyLedger>>({});
  const [clockSnapshot, setClockSnapshot] = useState<WorkdayClockSnapshot | null>(null);
  const clockReadyRef = useRef(!hasEmployeeRecord);
  const [clockReady, setClockReady] = useState(!hasEmployeeRecord);
  const [isAfterHours, setIsAfterHours] = useState(false);
  const isAfterHoursRef = useRef(false);
  const outOfOfficeNotifiedDaysRef = useRef<Set<string>>(new Set());
  const lastWalkInDayRef = useRef<string | null>(
    typeof window !== 'undefined' ? window.localStorage.getItem('x3m_last_walkin_day') : null
  );
  const overdueLeaveWarnedCycleRef = useRef<number>(0);
  const [weekendStatus, setWeekendStatus] = useState<WeekendWorkStatus>('none');
  const [weekendChillAvailable, setWeekendChillAvailable] = useState(false);
  const [weekendDayName, setWeekendDayName] = useState<string>('Saturday');
  const [weekendDayKey, setWeekendDayKey] = useState<string>('');
  const weekendMissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [briefsModalOpen, setBriefsModalOpen] = useState(false);
  const [pendingBriefs, setPendingBriefs] = useState<SystemBriefItem[]>(() =>
    buildDefaultPendingBriefs(assignedDesk.unitCode, trackName)
  );
  const weekendStatusRef = useRef<WeekendWorkStatus>('none');
  const weekendPromptedDaysRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    weekendStatusRef.current = weekendStatus;
  }, [weekendStatus]);
  useEffect(() => {
    return () => {
      if (weekendMissTimerRef.current) {
        clearTimeout(weekendMissTimerRef.current);
        weekendMissTimerRef.current = null;
      }
    };
  }, []);
  const dwellSinceRef = useRef<number>(Date.now());
  const firedEventsRef = useRef<Set<string>>(
    (() => {
      if (typeof window === 'undefined') return new Set<string>();
      try {
        const raw = window.localStorage.getItem('x3m_fired_events_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            return new Set<string>(parsed.filter((k): k is string => typeof k === 'string'));
          }
        }
      } catch {
        // Ignore malformed cache
      }
      return new Set<string>();
    })()
  );
  const markEventFired = useCallback((key: string) => {
    firedEventsRef.current.add(key);
    if (typeof window !== 'undefined') {
      try {
        const list = Array.from(firedEventsRef.current).slice(-120);
        window.localStorage.setItem('x3m_fired_events_v1', JSON.stringify(list));
      } catch {
        // Ignore storage quota issues
      }
    }
  }, []);
  const eventCooldownUntilRef = useRef<Record<string, number>>({});
  const nextRandomEventAtRef = useRef<number>(Date.now() + 60000);
  const activeEventRef = useRef<AgencyEncounter | null>(null);
  const dockContextRef = useRef<DockContextKey | null>(null);

  useEffect(() => {
    activeEventRef.current = activeEvent;
  }, [activeEvent]);

  useEffect(() => {
    dockContextRef.current = dockContext;
  }, [dockContext]);

  useEffect(() => {
    return () => {
      if (moveTipTimerRef.current) clearTimeout(moveTipTimerRef.current);
      if (dockReactionTimerRef.current) clearTimeout(dockReactionTimerRef.current);
      if (actionPropTimerRef.current) clearTimeout(actionPropTimerRef.current);
      if (passingGreetingTimerRef.current) clearTimeout(passingGreetingTimerRef.current);
      if (cdWalkTimerRef.current) clearTimeout(cdWalkTimerRef.current);
      if (ceoWalkTimerRef.current) clearTimeout(ceoWalkTimerRef.current);
      if (tgitTimerRef.current) clearTimeout(tgitTimerRef.current);
      if (buAlignmentTimerRef.current) clearTimeout(buAlignmentTimerRef.current);
      if (seatDockHideTimerRef.current) clearTimeout(seatDockHideTimerRef.current);
      if (mealTimerRef.current) clearTimeout(mealTimerRef.current);
      if (chowdeckTimerRef.current) clearTimeout(chowdeckTimerRef.current);
      if (rewardBurstTimerRef.current) clearTimeout(rewardBurstTimerRef.current);
      if (outdoorWalkIntervalRef.current) clearInterval(outdoorWalkIntervalRef.current);
      if (deskBreakTimerRef.current) clearTimeout(deskBreakTimerRef.current);
      if (brainstormReminderTimerRef.current) clearTimeout(brainstormReminderTimerRef.current);
      if (brainstormMissTimerRef.current) clearTimeout(brainstormMissTimerRef.current);
      if (reviewMissTimerRef.current) clearTimeout(reviewMissTimerRef.current);
      snookerFollowupTimersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  // Sync mute state + add subtle tactile game click sound on interactive button clicks in /office
  useEffect(() => {
    setAudioMuted(agencySound.isMuted());
    const onGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a[href]')) {
        agencySound.playClick();
      }
    };
    document.addEventListener('click', onGlobalClick, { capture: true });
    return () => document.removeEventListener('click', onGlobalClick, { capture: true });
  }, []);

  useEffect(() => {
    if (!mobileAreaMenuOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (mobileAreaMenuRef.current && !mobileAreaMenuRef.current.contains(e.target as Node)) {
        setMobileAreaMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [mobileAreaMenuOpen]);

  useEffect(() => {
    shouldWalkInRef.current = shouldWalkIn;
  }, [shouldWalkIn]);

  useEffect(() => {
    colleagueSpeechRef.current = Boolean(colleagueSpeech);
  }, [colleagueSpeech]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const pushAgencyNotification = useCallback(
    (input: {
      type: 'SYSTEM' | 'HR_NOTICE';
      title: string;
      message: string;
      payload?: QueryLetterPayload | null;
    }) => {
      const fallbackDto: NotificationItemDTO = {
        id: `fallback-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        type: input.type,
        title: input.title,
        message: input.message,
        payload: input.payload ?? null,
        isRead: false,
        readAt: null,
        createdAt: new Date().toISOString()
      };

      if (!hasEmployeeRecord) {
        setIncomingNotification(fallbackDto);
        return;
      }

      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input)
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          setIncomingNotification(data?.notification ?? fallbackDto);
        })
        .catch(() => {
          setIncomingNotification(fallbackDto);
        });
    },
    [hasEmployeeRecord]
  );

  const applyWalletEvent = useCallback(
    (
      eventType:
        | 'bu_brainstorm'
        | 'bu_alignment_attend'
        | 'bu_alignment_miss'
        | 'tgit_attend'
        | 'tgit_miss'
        | 'weekend_work_agree'
        | 'weekend_work_refuse'
        | 'weekend_work_miss'
        | 'missed_checkin'
        | 'bu_brainstorm_miss'
        | 'work_review_miss',
      delta: number
    ) => {
      setLiveWalletBalance((prev) => Math.max(0, (prev ?? 50000) + delta));
      if (delta > 0) {
        agencySound.playReward();
        const labelMap: Record<string, string> = {
          bu_brainstorm: 'Brainstorm Bonus',
          bu_alignment_attend: 'Alignment Bonus',
          tgit_attend: 'TGIT Bonus',
          weekend_work_agree: 'Weekend Shift Bonus'
        };
        setRewardBurst({
          id: Date.now(),
          amount: delta,
          label: labelMap[eventType] || 'Agency Reward'
        });
        setWalletPulse('credit');
        if (rewardBurstTimerRef.current) clearTimeout(rewardBurstTimerRef.current);
        rewardBurstTimerRef.current = setTimeout(() => {
          setRewardBurst(null);
          setWalletPulse(null);
        }, 3600);
      } else if (delta < 0) {
        agencySound.playPenalty();
        const debitLabelMap: Record<string, string> = {
          bu_alignment_miss: 'Missed BU Alignment',
          tgit_miss: 'Missed TGIT Session',
          weekend_work_refuse: 'Weekend Work Declined',
          weekend_work_miss: 'Missed Weekend Work Call',
          missed_checkin: 'Missed Daily Check-In',
          bu_brainstorm_miss: 'Brainstorm Skipped',
          work_review_miss: 'Work Review Missed'
        };
        setRewardBurst({
          id: Date.now(),
          amount: delta,
          label: debitLabelMap[eventType] || 'Wallet Deduction'
        });
        setWalletPulse('debit');
        if (rewardBurstTimerRef.current) clearTimeout(rewardBurstTimerRef.current);
        rewardBurstTimerRef.current = setTimeout(() => {
          setRewardBurst(null);
          setWalletPulse(null);
        }, 3600);
      }
      if (!hasEmployeeRecord) return;
      fetch('/api/wallet/reward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType,
          idempotencyKey: `${eventType}_${hiredGameDay}_${Date.now()}`
        })
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (typeof data?.balance === 'number') {
            setLiveWalletBalance(data.balance);
          }
        })
        .catch(() => { });
    },
    [hasEmployeeRecord, hiredGameDay]
  );

  // Hydrate server-authoritative wallet, marketplace collection, equipped gear, and HR state on mount
  const refreshWalletFromServer = useCallback(
    async (showLoader = false) => {
      if (!hasEmployeeRecord) return;
      if (showLoader) setWalletLedgerLoading(true);
      try {
        const r = await fetch('/api/wallet');
        if (!r.ok) return;
        const data = await r.json();
        if (typeof data?.wallet?.balance === 'number') {
          setLiveWalletBalance(data.wallet.balance);
        }
        if (typeof data?.wallet?.assetValue === 'number') {
          setWalletAssetValue(data.wallet.assetValue);
        }
        if (typeof data?.wallet?.netWorth === 'number') {
          setWalletNetWorth(data.wallet.netWorth);
        }
        if (Array.isArray(data?.transactions)) {
          setWalletTransactions(data.transactions);
        }
        if (Array.isArray(data?.ownedSlugs)) {
          setOwnedLifestyleIds(data.ownedSlugs);
        }
        if (data?.equipped && typeof data.equipped === 'object') {
          setEquippedLifestyle(data.equipped as EquippedLifestyleState);
        }
      } catch {
        // Keep local UI state on transient offline errors
      } finally {
        if (showLoader) setWalletLedgerLoading(false);
      }
    },
    [hasEmployeeRecord]
  );

  useEffect(() => {
    if (!hasEmployeeRecord) return;
    void refreshWalletFromServer(false);
    fetch('/api/hr/state')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const hr = data?.hrState;
        if (!hr) return;
        if (Array.isArray(hr.attendanceRecords)) {
          setAttendanceRecords(hr.attendanceRecords);
        }
        if (typeof hr.officeEngagementScore === 'number') {
          setOfficeEngagementScore(hr.officeEngagementScore);
        }
        if (typeof hr.lastLeaveCycle === 'number') {
          setLastLeaveCycle(hr.lastLeaveCycle);
        }
        if (hr.activeLeave) {
          setActiveLeave(hr.activeLeave);
        }
      })
      .catch(() => { });
  }, [hasEmployeeRecord, refreshWalletFromServer]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const rawAttributes = window.localStorage.getItem(PLAYER_ATTRIBUTES_STORAGE_KEY);
      if (rawAttributes) {
        setAttributes(normalizePlayerAttributes(JSON.parse(rawAttributes)));
      }
    } catch {
      // Ignore malformed stored attributes
    }
    try {
      const rawLedgers = window.localStorage.getItem(WORKDAY_LEDGER_STORAGE_KEY);
      if (rawLedgers) {
        workdayLedgersRef.current = normalizeWorkdayLedgers(JSON.parse(rawLedgers));
      }
    } catch {
      // Ignore malformed stored workday ledgers
    }
    setAttributesHydrated(true);
  }, []);

  useEffect(() => {
    if (!attributesHydrated || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(PLAYER_ATTRIBUTES_STORAGE_KEY, JSON.stringify(attributes));
    } catch {
      // Ignore storage quota issues
    }
  }, [attributes, attributesHydrated]);

  // Sync authoritative server clock + wallet gently on mount and periodically for stipulated & random timing
  useEffect(() => {
    if (!hasEmployeeRecord) return;
    let active = true;

    const parseClockDetails = (
      formattedDate?: string,
      formattedTime?: string,
      clockIsWeekend?: boolean,
      clockHour?: number,
      clockMinute?: number,
      clockDayOfWeek?: string,
      clockGameDay?: number
    ) => {
      if (formattedDate) {
        gameClockRef.current.dayKey = formattedDate;
      }
      if (typeof clockGameDay === 'number' && Number.isFinite(clockGameDay)) {
        gameClockRef.current.gameDay = Math.max(1, Math.floor(clockGameDay));
      }
      const dayMatch = formattedDate?.match(/\((Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\)/i);
      if (clockDayOfWeek) {
        gameClockRef.current.dayName = clockDayOfWeek;
      } else if (dayMatch) {
        gameClockRef.current.dayName = dayMatch[1];
      }
      if (typeof clockHour === 'number' && typeof clockMinute === 'number') {
        gameClockRef.current.hour = clockHour;
        gameClockRef.current.minute = clockMinute;
      } else {
        const timeMatch = formattedTime?.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
        if (timeMatch) {
          let h = parseInt(timeMatch[1], 10);
          const min = parseInt(timeMatch[2], 10);
          const meridiem = timeMatch[3].toUpperCase();
          if (meridiem === 'PM' && h < 12) h += 12;
          if (meridiem === 'AM' && h === 12) h = 0;
          gameClockRef.current.hour = h;
          gameClockRef.current.minute = min;
        }
      }
      const detectedWeekend =
        typeof clockIsWeekend === 'boolean'
          ? clockIsWeekend
          : /saturday|sunday/i.test(gameClockRef.current.dayName);
      gameClockRef.current.isWeekend = detectedWeekend;
      clockReadyRef.current = true;
      setClockSnapshot((prev) => {
        const next: WorkdayClockSnapshot = {
          dayKey: gameClockRef.current.dayKey,
          dayName: gameClockRef.current.dayName,
          gameDay: gameClockRef.current.gameDay,
          hour: gameClockRef.current.hour,
          minute: gameClockRef.current.minute,
          isWeekend: detectedWeekend
        };
        if (
          prev &&
          prev.dayKey === next.dayKey &&
          prev.dayName === next.dayName &&
          prev.gameDay === next.gameDay &&
          prev.hour === next.hour &&
          prev.minute === next.minute &&
          prev.isWeekend === next.isWeekend
        ) {
          return prev;
        }
        return next;
      });

      // Official X3M working hours: 8:00 AM (480 min) to 5:30 PM (1050 min)
      const minsInDay = gameClockRef.current.hour * 60 + gameClockRef.current.minute;
      const outsideWorkHours = minsInDay < 8 * 60 || minsInDay >= 17 * 60 + 30;
      isAfterHoursRef.current = outsideWorkHours;
      setIsAfterHours(outsideWorkHours);

      const dayKeyNow = gameClockRef.current.dayKey;
      let resolvedWeekendStatus: WeekendWorkStatus = 'none';

      if (detectedWeekend) {
        setWeekendDayName(gameClockRef.current.dayName);
        setWeekendDayKey(dayKeyNow);
        const storageKey = `x3m_weekend_decision_${dayKeyNow}`;
        const rollKey = `x3m_weekend_roll_${dayKeyNow}`;
        const savedDecision =
          typeof window !== 'undefined' ? window.localStorage.getItem(storageKey) : null;
        let savedRoll =
          typeof window !== 'undefined' ? window.localStorage.getItem(rollKey) : null;
        if (!savedRoll) {
          // Random urgent weekend work call (~45% chance per weekend day; NOT every weekend)
          savedRoll = Math.random() < 0.45 ? 'urgent_call' : 'chill_weekend';
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(rollKey, savedRoll);
          }
        }
        if (
          savedDecision === 'working' ||
          savedDecision === 'out_of_office' ||
          savedDecision === 'voluntary_weekend'
        ) {
          resolvedWeekendStatus = savedDecision;
          setWeekendStatus(savedDecision);
          setWeekendChillAvailable(savedDecision === 'out_of_office');
        } else if (savedRoll === 'chill_weekend') {
          resolvedWeekendStatus = 'out_of_office';
          setWeekendStatus('out_of_office');
          setWeekendChillAvailable(true);
        } else if (!weekendPromptedDaysRef.current.has(dayKeyNow)) {
          weekendPromptedDaysRef.current.add(dayKeyNow);
          resolvedWeekendStatus = 'pending';
          setWeekendStatus('pending');
          setWeekendChillAvailable(false);
          pushAgencyNotification({
            type: 'SYSTEM',
            title: `Weekend Work Call · ${gameClockRef.current.dayName}`,
            message:
              'Client request needs to go out, the lead has called for a weekend work to meet up with time.'
          });
        } else {
          resolvedWeekendStatus = weekendStatusRef.current;
        }
      } else if (weekendStatusRef.current !== 'none') {
        resolvedWeekendStatus = 'none';
        setWeekendStatus('none');
        setWeekendChillAvailable(false);
      }

      const effectiveOutOfOffice =
        resolvedWeekendStatus === 'out_of_office' ||
        (outsideWorkHours &&
          resolvedWeekendStatus !== 'working' &&
          resolvedWeekendStatus !== 'pending' &&
          resolvedWeekendStatus !== 'voluntary_weekend');

      if (effectiveOutOfOffice) {
        setShouldWalkIn(false);
        shouldWalkInRef.current = false;
        const oooNotifKey = `ooo_${dayKeyNow}`;
        if (!outOfOfficeNotifiedDaysRef.current.has(oooNotifKey)) {
          outOfOfficeNotifiedDaysRef.current.add(oooNotifKey);
          const isChillWeekend =
            detectedWeekend &&
            typeof window !== 'undefined' &&
            window.localStorage.getItem(`x3m_weekend_roll_${dayKeyNow}`) === 'chill_weekend';
          pushAgencyNotification({
            type: 'SYSTEM',
            title: isChillWeekend
              ? `It's the Weekend · ${gameClockRef.current.dayName}`
              : 'Out of Office · Closed for the Day',
            message: isChillWeekend
              ? `No urgent client call today. Enjoy your ${gameClockRef.current.dayName} — or tap "Go to the office" anytime to come in on your own terms.`
              : resolvedWeekendStatus === 'out_of_office'
                ? `You declined weekend work for ${gameClockRef.current.dayName}. Your character is out of the office resting — you can still attend to pending briefs.`
                : 'Official X3M Ideas working hours are 8:00 AM – 5:30 PM. Your character is out of the office until 8:00 AM — you can still attend to pending briefs.'
          });
        }
      } else if (
        resolvedWeekendStatus !== 'voluntary_weekend' &&
        (!detectedWeekend || resolvedWeekendStatus === 'working')
      ) {
        // Resuming a new work day (8:00 AM – 5:30 PM): walk in from outside through Reception & trigger welcome conversation
        if (dayKeyNow && lastWalkInDayRef.current !== dayKeyNow) {
          lastWalkInDayRef.current = dayKeyNow;
          if (typeof window !== 'undefined') {
            window.localStorage.setItem('x3m_last_walkin_day', dayKeyNow);
          }
          if (!shouldWalkInRef.current) {
            firedEventsRef.current.delete('welcome_reception');
            enteredBuildingRef.current = false;
            firstBUArrivalDoneRef.current = false;
            setIsFirstBUArrival(false);
            setSeatedState(null);
            setActiveProp(null);
            setPreset('entrance');
            setWalkKey((k) => k + 1);
            shouldWalkInRef.current = true;
            setShouldWalkIn(true);
          }
        }
      }
    };

    const syncClock = () => {
      fetch('/api/clock/sync')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!active) return;
          if (!data?.clock) {
            clockReadyRef.current = true;
            setClockReady(true);
            return;
          }
          const cleanDayName =
            data.clock.dayOfWeek ||
            String(data.clock.formattedDate || '')
              .replace(/^Day\s+\d+\s*/i, '')
              .replace(/[()]/g, '')
              .trim() ||
            'Monday';
          setLiveClockLabel(`${cleanDayName} · ${data.clock.formattedTime}`);
          if (Array.isArray(data.payrollPayouts) && data.payrollPayouts.length > 0) {
            const latestPayout = data.payrollPayouts[data.payrollPayouts.length - 1];
            if (typeof latestPayout?.newBalance === 'number') {
              setLiveWalletBalance(latestPayout.newBalance);
            }
            agencySound.playReward();
            setRewardBurst({
              id: Date.now(),
              amount: latestPayout.amount,
              label: `Month ${latestPayout.month} Salary Credited!`
            });
            if (rewardBurstTimerRef.current) clearTimeout(rewardBurstTimerRef.current);
            rewardBurstTimerRef.current = setTimeout(() => {
              setRewardBurst(null);
            }, 4000);
            pushAgencyNotification({
              type: 'SYSTEM',
              title: `Monthly Salary Credited · Month ${latestPayout.month}`,
              message: `Your monthly salary of ₦${Number(latestPayout.amount).toLocaleString()} has been paid into your wallet.`
            });
          }
          if (typeof data.clock.currentDay === 'number') {
            const gDay = data.clock.currentDay;
            setCurrentGameDay(gDay);
            const daysPostOnboarding = Math.max(0, gDay - hiredGameDay);
            const cycle = Math.floor(daysPostOnboarding / 60);
            const savedCycle =
              typeof window !== 'undefined'
                ? parseInt(window.localStorage.getItem('x3m_last_leave_cycle_60') || '0', 10) || 0
                : 0;
            const deferredCycle =
              typeof window !== 'undefined'
                ? parseInt(window.localStorage.getItem('x3m_leave_deferred_cycle_60') || '0', 10) || 0
                : 0;
            if (cycle >= 1 && cycle > savedCycle && leaveNotifiedCycleRef.current < cycle) {
              leaveNotifiedCycleRef.current = cycle;
              pushAgencyNotification({
                type: 'SYSTEM',
                title: '60-Day Leave Window Open',
                message: `You have completed 60 game days post-onboarding at X3M Ideas (Day ${gDay}) and are eligible to apply for 2, 5, or 7 days of paid leave.`
              });
              if (deferredCycle < cycle) {
                setLeavePromptOpen(true);
              }
            }
          }
          parseClockDetails(
            data.clock.formattedDate,
            data.clock.formattedTime,
            data.clock.isWeekend,
            data.clock.currentHour,
            data.clock.currentMinute,
            data.clock.dayOfWeek,
            data.clock.currentDay
          );
          setClockReady(true);
        })
        .catch(() => {
          if (active) {
            clockReadyRef.current = true;
            setClockReady(true);
          }
        });
    };

    syncClock();
    const clockInterval = setInterval(syncClock, 20000);

    fetch('/api/wallet')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || typeof data?.wallet?.balance !== 'number') return;
        setLiveWalletBalance(data.wallet.balance);
      })
      .catch(() => { });

    return () => {
      active = false;
      clearInterval(clockInterval);
    };
  }, [hasEmployeeRecord, pushAgencyNotification]);

  const adjustAttributes = useCallback((delta: Partial<PlayerAttributes>) => {
    setAttributes((prev) => applyPlayerAttributeDelta(prev, delta));
  }, []);

  const showTimedReaction = useCallback((msg: string, durationMs = 3800) => {
    setDockReaction(msg);
    if (dockReactionTimerRef.current) clearTimeout(dockReactionTimerRef.current);
    dockReactionTimerRef.current = setTimeout(() => {
      setDockReaction(null);
    }, durationMs);
  }, []);

  const persistWorkdayLedgers = useCallback(
    (ledgers: Record<string, WorkdayEnergyLedger>) => {
      workdayLedgersRef.current = ledgers;
      if (typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(WORKDAY_LEDGER_STORAGE_KEY, JSON.stringify(ledgers));
      } catch {
        // Ignore storage quota issues
      }
    },
    []
  );

  const recordOfficeActivity = useCallback(
    (activity: WorkdayActivityKey) => {
      if (!clockReadyRef.current) return;
      const clock = gameClockRef.current;
      if (clock.isWeekend || !isWeekdayGameDay(clock.gameDay, clock.dayName)) return;
      const dayKey = clock.dayKey || `Day ${clock.gameDay}`;
      const existing = workdayLedgersRef.current[dayKey];
      if (existing?.settled) return;
      const baseLedger =
        existing ??
        createWorkdayLedger({
          dayKey,
          dayName: clock.dayName,
          gameDay: clock.gameDay
        });
      const nextLedger = recordActivityInLedger(baseLedger, activity);
      if (existing && nextLedger === existing) return;
      persistWorkdayLedgers(
        pruneWorkdayLedgers({
          ...workdayLedgersRef.current,
          [dayKey]: nextLedger
        })
      );
    },
    [persistWorkdayLedgers]
  );

  const recordOfficeCheckIn = useCallback(() => {
    if (!clockReadyRef.current) return;
    const clock = gameClockRef.current;
    if (clock.isWeekend || !isWeekdayGameDay(clock.gameDay, clock.dayName)) return;
    const dayKey = clock.dayKey || `Day ${clock.gameDay}`;
    const existing = workdayLedgersRef.current[dayKey];
    if (existing?.settled || existing?.checkedIn) return;
    const baseLedger =
      existing ??
      createWorkdayLedger({
        dayKey,
        dayName: clock.dayName,
        gameDay: clock.gameDay
      });
    const nextLedger = markWorkdayCheckedIn(baseLedger);
    if (existing && nextLedger === existing) return;
    persistWorkdayLedgers(
      pruneWorkdayLedgers({
        ...workdayLedgersRef.current,
        [dayKey]: nextLedger
      })
    );
  }, [persistWorkdayLedgers]);

  // Settle every weekday ledger once the server clock passes 5:30 PM or rolls to a new day.
  useEffect(() => {
    if (!clockSnapshot) return;
    const dueLedgers = Object.values(workdayLedgersRef.current)
      .filter((ledger) => shouldSettleWorkdayLedger(ledger, clockSnapshot))
      .sort((a, b) => a.gameDay - b.gameDay);
    if (dueLedgers.length === 0) return;

    const settledAtIso = new Date().toISOString();
    const nextLedgers: Record<string, WorkdayEnergyLedger> = { ...workdayLedgersRef.current };
    let totalDepletion = 0;
    let latestActive:
      | { ledger: WorkdayEnergyLedger; breakdown: ReturnType<typeof computeWorkdayEnergyBreakdown> }
      | null = null;

    for (const ledger of dueLedgers) {
      const breakdown = computeWorkdayEnergyBreakdown(ledger);
      totalDepletion += breakdown.totalDepletion;
      if (breakdown.active) {
        latestActive = { ledger, breakdown };
      }
      nextLedgers[ledger.dayKey] = {
        ...ledger,
        settled: true,
        settledDepletion: breakdown.totalDepletion,
        settledAtIso
      };
    }

    persistWorkdayLedgers(pruneWorkdayLedgers(nextLedgers));

    if (totalDepletion > 0 && latestActive) {
      const { ledger, breakdown } = latestActive;
      const parts = [`base ${breakdown.baseDrain}`];
      if (breakdown.workDrain > 0) parts.push(`work ${breakdown.workDrain}`);
      if (breakdown.interactionDrain > 0) parts.push(`interactions ${breakdown.interactionDrain}`);
      if (breakdown.restRecovery > 0) parts.push(`breaks -${breakdown.restRecovery}`);
      const settledWorkdayCount = dueLedgers.filter((due) =>
        isWeekdayGameDay(due.gameDay, due.dayName)
      ).length;
      const dayCountNote =
        settledWorkdayCount > 1 ? `${settledWorkdayCount} workdays settled. ` : '';
      showTimedReaction(
        `End of workday: energy -${totalDepletion} (${parts.join(', ')}).`,
        6200
      );
      pushAgencyNotification({
        type: 'SYSTEM',
        title: `End of Workday · Energy -${totalDepletion}`,
        message: `${dayCountNote}${ledger.dayName} at X3M Ideas left you drained: ${parts.join(', ')}. Total energy lost: ${totalDepletion}. Rest up before tomorrow.`
      });
    } else if (latestActive) {
      showTimedReaction(
        'End of workday: your water, meals and breaks kept your energy steady.',
        5600
      );
    }
  }, [clockSnapshot, persistWorkdayLedgers, pushAgencyNotification, showTimedReaction]);

  const dismissOtherPopups = useCallback(
    (
      keep?:
        | 'event'
        | 'object'
        | 'speech'
        | 'preserve_speech'
        | 'dock'
        | 'career'
        | 'briefs'
        | 'weekend'
        | 'wellness'
        | 'walk_complete'
        | 'leave'
        | 'leave_prompt'
        | 'promotion'
        | 'lifestyle'
        | 'collection'
        | 'wallet_ledger'
    ) => {
      if (keep !== 'event') setActiveEvent(null);
      if (keep !== 'object') setActiveObjectPopup(null);
      if (keep !== 'speech' && keep !== 'preserve_speech') {
        setColleagueSpeech(null);
        setBuAlignmentUnit(null);
      }
      if (keep !== 'dock') setDockContext(null);
      if (keep !== 'career') setCareerDrawerOpen(false);
      if (keep !== 'briefs') setBriefsModalOpen(false);
      if (keep !== 'wellness') setWellnessModalAction(null);
      if (keep !== 'walk_complete') setWalkCompleteModalOpen(false);
      if (keep !== 'leave') setLeaveModalOpen(false);
      if (keep !== 'leave_prompt') setLeavePromptOpen(false);
      if (keep !== 'promotion') setPromotionModalOpen(false);
      if (keep !== 'lifestyle') setLifestyleOpen(false);
      if (keep !== 'collection') setCollectionOpen(false);
      if (keep !== 'wallet_ledger') setWalletLedgerOpen(false);
      setShowMoveTip(false);
      setMobileAreaMenuOpen(false);
    },
    []
  );

  // Enforce strict modal mutual exclusion whenever Weekend Work Modal or Colleague Speech Box opens
  useEffect(() => {
    if (weekendStatus === 'pending') {
      dismissOtherPopups('weekend');
    }
  }, [weekendStatus, dismissOtherPopups]);

  useEffect(() => {
    if (colleagueSpeech) {
      dismissOtherPopups('speech');
    }
  }, [colleagueSpeech, dismissOtherPopups]);

  // Helper to show an event anchored cleanly above the player's head without blocking character view
  const presentEvent = useCallback(
    (evt: AgencyEncounter) => {
      dismissOtherPopups('event');
      if (isCharacterAnchoredEvent(evt.id)) {
        setCharPopupPos([
          playerPosRef.current.x,
          playerPosRef.current.y + 2.35,
          playerPosRef.current.z
        ]);
      }
      setActiveEvent(evt);
    },
    [dismissOtherPopups]
  );

  const finishBuAlignmentHuddle = useCallback(() => {
    if (buAlignmentTimerRef.current) {
      clearTimeout(buAlignmentTimerRef.current);
      buAlignmentTimerRef.current = null;
    }
    setBuAlignmentUnit(null);
    setColleagueSpeech(null);
    presentEvent(GET_BACK_TO_WORK_EVENT);
  }, [presentEvent]);

  // Stipulated (Per-Day) + Continuous Spread-Out Random Office Event Director
  useEffect(() => {
    const scheduler = setInterval(() => {
      const { dayKey, dayName, hour, minute, isWeekend } = gameClockRef.current;

      // While out of office, on approved leave, or visiting on a voluntary chill weekend, pause all typical in-office events & check-in penalties
      if (
        isOnApprovedLeaveTodayRef.current ||
        weekendStatusRef.current === 'out_of_office' ||
        weekendStatusRef.current === 'pending' ||
        weekendStatusRef.current === 'voluntary_weekend' ||
        (isAfterHoursRef.current && weekendStatusRef.current !== 'working')
      ) {
        return;
      }

      // Stipulated 9:30 AM Check-In Reminder (weekdays only, if player hasn't checked in yet)
      const hasCheckedInToday = attendanceRecordsRef.current.some((r) => r.dayKey === dayKey);
      const checkInRemKey = `${dayKey}_checkin_reminder_930`;
      if (
        !isWeekend &&
        Boolean(dayKey) &&
        !hasCheckedInToday &&
        hour === 9 &&
        minute >= 30 &&
        !firedEventsRef.current.has(checkInRemKey)
      ) {
        markEventFired(checkInRemKey);
        pushAgencyNotification({
          type: 'SYSTEM',
          title: 'Check-In Reminder · 9:30 AM',
          message: `You haven't checked in for ${dayName} yet. Please check in before 10:00 AM to avoid missing the workday and a ₦50,000 wallet deduction.`
        });
        showTimedReaction(
          'Reminder: Check in before 10:00 AM to avoid a ₦50,000 missed workday deduction.',
          4800
        );
      }

      // Stipulated 10:00 AM Missed Check-In Penalty (weekdays only -> -₦50,000 + inbox notice + HR Hub log)
      const checkInMissKey = `${dayKey}_checkin_missed_1000`;
      if (
        !isWeekend &&
        Boolean(dayKey) &&
        !hasCheckedInToday &&
        hour >= 10 &&
        !firedEventsRef.current.has(checkInMissKey)
      ) {
        markEventFired(checkInMissKey);
        const missedRecord = {
          dayKey,
          dayName,
          gameDay: currentGameDay,
          checkedInAt: '—',
          status: 'Missed' as const,
          recordedAtIso: new Date().toISOString()
        };
        setAttendanceRecords((prev) => {
          if (prev.some((r) => r.dayKey === dayKey)) return prev;
          const updated = [missedRecord, ...prev].slice(0, 60);
          if (typeof window !== 'undefined') {
            try {
              window.localStorage.setItem('x3m_attendance_records_v1', JSON.stringify(updated));
            } catch {
              // Ignore storage quota issues
            }
          }
          return updated;
        });
        applyWalletEvent('missed_checkin', -50000);
        if (hasEmployeeRecord) {
          fetch('/api/hr/state', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'miss_checkin',
              dayKey,
              dayName,
              gameDay: currentGameDay
            })
          }).catch(() => { });
        }
        pushAgencyNotification({
          type: 'SYSTEM',
          title: `Missed Check-In · -₦50,000 (${dayName})`,
          message: `You did not check in before 10:00 AM for ${dayName} (Day ${currentGameDay}). You have missed the workday and ₦50,000 has been deducted from your wallet.`
        });
        showTimedReaction(
          `Missed check-in for ${dayName} — -₦50,000 deducted from your wallet.`,
          5600
        );
      }

      // Stipulated 9:45 AM BU Alignment Notification Reminder (weekdays only)
      const alignRemKey = `${dayKey}_bu_alignment_reminder`;
      if (!isWeekend && hour === 9 && minute >= 45 && !firedEventsRef.current.has(alignRemKey)) {
        markEventFired(alignRemKey);
        pushAgencyNotification({
          type: 'SYSTEM',
          title: 'BU Alignment Reminder · 10:00 AM',
          message: `Heads up! Your ${assignedDesk.unitCode} morning alignment session starts in 15 minutes at 10:00 AM (+₦5,000 attend / -₦5,000 miss).`
        });
      }

      // Stipulated Thursday 4:15 PM TGIT Notification Reminder (every Thursday)
      const tgitRemKey = `${dayKey}_tgit_reminder`;
      if (
        dayName.toLowerCase() === 'thursday' &&
        hour === 16 &&
        minute >= 15 &&
        !firedEventsRef.current.has(tgitRemKey)
      ) {
        markEventFired(tgitRemKey);
        pushAgencyNotification({
          type: 'SYSTEM',
          title: 'TGIT Reminder · 4:30 PM',
          message:
            "Thank God It's Thursday! Everyone gathers at the center of the office at 4:30 PM — don't miss it!"
        });
      }

      if (
        shouldWalkInRef.current ||
        activeEventRef.current ||
        colleagueSpeechRef.current ||
        dockContextRef.current
      ) {
        return;
      }

      const now = Date.now();

      // Stipulated 10:00 AM BU Morning Alignment ("Brainstorming session is on now") + Inbox log (weekdays only)
      const alignKey = `${dayKey}_bu_alignment`;
      if (!isWeekend && hour === 10 && !firedEventsRef.current.has(alignKey)) {
        markEventFired(alignKey);
        pushAgencyNotification({
          type: 'SYSTEM',
          title: 'Morning Alignment · Brainstorming session is on now',
          message: `Your ${assignedDesk.unitCode} 10:00 AM alignment & brainstorming session is live now. Join to earn +₦5,000.`
        });
        presentEvent(BU_ALIGNMENT_EVENT);
        nextRandomEventAtRef.current = now + 75000 + Math.random() * 40000;
        return;
      }

      // Weekly Monday Brief Drop (Monday between 11:00 AM and 1:00 PM) -> "New brief alert" + 7 in-game day deadline
      const weeklyBriefKey = `${dayKey}_weekly_brief_drop`;
      const weeklyDropOffsetMin = (currentGameDay * 37) % 115; // spreads naturally across 11:00 AM - 12:55 PM
      const minsSince11am = (hour - 11) * 60 + minute;
      if (
        dayName.toLowerCase() === 'monday' &&
        hour >= 11 &&
        hour < 13 &&
        minsSince11am >= weeklyDropOffsetMin &&
        !firedEventsRef.current.has(weeklyBriefKey)
      ) {
        markEventFired(weeklyBriefKey);
        agencySound.playPopup();
        if (hasEmployeeRecord) {
          fetch('/api/briefs/drop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ kind: 'weekly' })
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((dropData: { dropped?: boolean; title?: string | null } | null) => {
              const briefLabel = dropData?.title ? `"${dropData.title}"` : 'your new weekly brief';
              pushAgencyNotification({
                type: 'HR_NOTICE',
                title: 'New brief alert',
                message: `Weekly Brief Drop: ${briefLabel} is now live in Client Briefs. Deadline: 7 in-game days (75% pass mark, up to 2 retries).`
              });
              showTimedReaction('New brief alert! Check My inbox or Client Briefs (7-day deadline).', 4800);
              return fetch('/api/briefs/assignments');
            })
            .then((r) => (r && r.ok ? r.json() : null))
            .then((ovData: { overview?: EmployeeAssessmentOverviewDTO } | null) => {
              if (ovData?.overview) {
                const { mandatoryRequired, mandatoryCompleted } = ovData.overview.summary;
                setLiveMandatoryPendingCount(Math.max(0, mandatoryRequired - mandatoryCompleted));
              }
            })
            .catch(() => {
              pushAgencyNotification({
                type: 'HR_NOTICE',
                title: 'New brief alert',
                message:
                  'Your weekly campaign brief has dropped in Client Briefs! Deadline: 7 in-game days (75% pass mark, up to 2 retries).'
              });
            });
        } else {
          pushAgencyNotification({
            type: 'HR_NOTICE',
            title: 'New brief alert',
            message:
              'Your weekly campaign brief has dropped in Client Briefs! Deadline: 7 in-game days.'
          });
          showTimedReaction('New brief alert! Check My inbox or Client Briefs.', 4500);
        }
      }

      // Mid-Week Generic Brief Drop (Wednesday between 11:00 AM and 1:00 PM) -> Ad Industry & X3M Quiz (+₦20,000)
      const midweekBriefKey = `${dayKey}_midweek_brief_drop`;
      const midweekDropOffsetMin = (currentGameDay * 29) % 110;
      if (
        dayName.toLowerCase() === 'wednesday' &&
        hour >= 11 &&
        hour < 13 &&
        minsSince11am >= midweekDropOffsetMin &&
        !firedEventsRef.current.has(midweekBriefKey)
      ) {
        markEventFired(midweekBriefKey);
        agencySound.playPopup();
        if (hasEmployeeRecord) {
          fetch('/api/briefs/drop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ kind: 'midweek' })
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((dropData: { dropped?: boolean; title?: string | null; reward?: number } | null) => {
              const briefLabel = dropData?.title ? `"${dropData.title}"` : 'Mid-Week Agency Pulse';
              const rewardText = `₦${(dropData?.reward ?? 20000).toLocaleString()}`;
              pushAgencyNotification({
                type: 'HR_NOTICE',
                title: 'New brief alert · Mid-Week Brief',
                message: `${briefLabel} just dropped! Complete this mid-week Ad Industry & X3M brief at 75%+ to earn ${rewardText} and boost your promotion performance review.`
              });
              showTimedReaction(`Mid-Week Brief dropped! Earn ${rewardText} in Client Briefs.`, 5000);
            })
            .catch(() => {
              pushAgencyNotification({
                type: 'HR_NOTICE',
                title: 'New brief alert · Mid-Week Brief',
                message:
                  'A mid-week Ad Industry & X3M Ideas brief has dropped! Pass at 75%+ to earn ₦20,000 and boost your promotion review.'
              });
            });
        }
      }

      // Stipulated 1:00 PM - 2:00 PM Lunch Time (every day, floats above character)
      const lunchKey = `${dayKey}_lunch_time`;
      if (hour === 13 && !firedEventsRef.current.has(lunchKey)) {
        markEventFired(lunchKey);
        presentEvent(LUNCH_TIME_EVENT);
        nextRandomEventAtRef.current = now + 75000 + Math.random() * 40000;
        return;
      }

      // Stipulated Thursday 4:30 PM TGIT + Inbox log
      const tgitKey = `${dayKey}_tgit_thursday`;
      if (
        dayName.toLowerCase() === 'thursday' &&
        hour === 16 &&
        minute >= 30 &&
        !firedEventsRef.current.has(tgitKey)
      ) {
        markEventFired(tgitKey);
        pushAgencyNotification({
          type: 'SYSTEM',
          title: "TGIT Is Live · Thank God It's Thursday!",
          message:
            'The whole X3M team is gathering at the center of the office right now (+₦5,000 attend / -₦5,000 miss).'
        });
        presentEvent(TGIT_EVENT);
        nextRandomEventAtRef.current = now + 80000 + Math.random() * 40000;
        return;
      }

      // Global spacing window (90–150s minimum quiet stretch between any two random events)
      if (now < nextRandomEventAtRef.current) return;

      // Layer 1: Continuous Office Loop Eligibility (minimum 20+ minute per-event cooldowns — never one-shot)
      const isOffCooldown = (id: string) => (eventCooldownUntilRef.current[id] ?? 0) <= now;
      const dwellSeconds = (now - dwellSinceRef.current) / 1000;
      const distToDesk = Math.hypot(
        playerPosRef.current.x - assignedDesk.deskPos[0],
        playerPosRef.current.z - assignedDesk.deskPos[2]
      );
      const isInsideBuilding = playerPosRef.current.x > -11.5;

      const weightedPool: Array<{
        event: AgencyEncounter;
        weight: number;
        minCooldownMin: number;
        jitterMin: number;
      }> = [];

      if (dwellSeconds >= 60 && isOffCooldown('lead_alignment_chat')) {
        weightedPool.push({ event: LEAD_ALIGNMENT_CHAT_EVENT, weight: 22, minCooldownMin: 20, jitterMin: 10 });
      }
      if (dwellSeconds >= 60 && isOffCooldown('work_review_lead')) {
        weightedPool.push({ event: WORK_REVIEW_LEAD_EVENT, weight: 22, minCooldownMin: 20, jitterMin: 10 });
      }
      if (isOffCooldown('bu_brainstorm')) {
        weightedPool.push({ event: BU_BRAINSTORM_EVENT, weight: 18, minCooldownMin: 20, jitterMin: 12 });
      }
      if (isOffCooldown('dry_run_cd')) {
        const dryRunBundle = createDryRunEvent();
        activeDryRunMetaRef.current = {
          brand: dryRunBundle.brand,
          sessionKind: dryRunBundle.sessionKind
        };
        weightedPool.push({ event: dryRunBundle.event, weight: 16, minCooldownMin: 20, jitterMin: 12 });
      }
      if (isInsideBuilding && distToDesk <= 5.5 && isOffCooldown('cd_passing')) {
        weightedPool.push({ event: CD_PASSING_EVENT, weight: 14, minCooldownMin: 22, jitterMin: 12 });
      }
      // Breakfast only starts from 9:00 AM (working day starts at 8:00 AM)
      if (hour >= 9 && hour < 12 && isOffCooldown('breakfast_choice')) {
        weightedPool.push({ event: BREAKFAST_EVENT, weight: 14, minCooldownMin: 25, jitterMin: 15 });
      }
      // Steve Babaeko (CEO) appears strictly ONCE per in-game day, walking across any part of the office
      const ceoDayKey = `${dayKey}_ceo_walkby`;
      if (!firedEventsRef.current.has(ceoDayKey)) {
        weightedPool.push({ event: CEO_WALKBY_EVENT, weight: 5, minCooldownMin: 35, jitterMin: 15 });
      }

      if (weightedPool.length === 0) return;

      // Layer 2: Stochastic Roll (35% chance to fire; 65% chance to keep a natural quiet stretch)
      if (Math.random() > 0.35) {
        nextRandomEventAtRef.current = now + 25000 + Math.random() * 25000;
        return;
      }

      // Layer 3: Weighted Roulette Selection
      const totalWeight = weightedPool.reduce((sum, item) => sum + item.weight, 0);
      let roll = Math.random() * totalWeight;
      let picked = weightedPool[0];
      for (const item of weightedPool) {
        roll -= item.weight;
        if (roll <= 0) {
          picked = item;
          break;
        }
      }

      const chosen = picked.event;
      const perEventCooldownMs =
        (picked.minCooldownMin + Math.random() * picked.jitterMin) * 60 * 1000;
      eventCooldownUntilRef.current[chosen.id] = now + perEventCooldownMs;
      nextRandomEventAtRef.current = now + 90000 + Math.random() * 60000;

      if (chosen.id === 'cd_passing') {
        setCdWalkingActive(true);
        if (cdWalkTimerRef.current) clearTimeout(cdWalkTimerRef.current);
        cdWalkTimerRef.current = setTimeout(() => setCdWalkingActive(false), 9500);
        presentEvent(chosen);
      } else if (chosen.id === 'ceo_walkby') {
        // Strictly once per in-game day; can stroll across any part of the office OR near the player
        markEventFired(ceoDayKey);
        const officeWalkAnchors: [number, number, number][] = [
          [-5.5, 0, 3.6], // Reception corridor
          [-0.6, 0, -1.8], // Central hub / snooker aisle
          [-6.6, 0, -2.6], // BU1 wing
          [5.4, 0, -2.6], // BU2 wing
          [5.4, 0, 1.8] // BU3 wing
        ];
        const passNearPlayer = Math.random() < 0.5;
        const chosenAnchor: [number, number, number] = passNearPlayer
          ? [playerPosRef.current.x, playerPosRef.current.y, playerPosRef.current.z]
          : officeWalkAnchors[Math.floor(Math.random() * officeWalkAnchors.length)];

        setCeoAnchorPos(chosenAnchor);
        setCeoWalkingActive(true);
        if (ceoWalkTimerRef.current) clearTimeout(ceoWalkTimerRef.current);
        ceoWalkTimerRef.current = setTimeout(() => setCeoWalkingActive(false), 9500);

        const distToCeo = Math.hypot(
          playerPosRef.current.x - chosenAnchor[0],
          playerPosRef.current.z - chosenAnchor[2]
        );
        if (distToCeo <= 4.5) {
          presentEvent(chosen);
        } else {
          showTimedReaction('Steve Babaeko (CEO) is strolling across the studio floor.', 4500);
        }
      } else {
        if (chosen.id === 'bu_brainstorm') {
          brainstormPenalizedRef.current = false;
          pushAgencyNotification({
            type: 'SYSTEM',
            title: `${assignedDesk.unitCode} Brainstorm Session`,
            message: `Your Business Unit (${assignedDesk.unitCode}) just called for a campaign brainstorm (+₦5,000 bonus).`
          });
          // 3-minute reminder notification (both pop-up and Email Inbox) if player hasn't joined yet
          if (brainstormReminderTimerRef.current) clearTimeout(brainstormReminderTimerRef.current);
          brainstormReminderTimerRef.current = setTimeout(() => {
            pushAgencyNotification({
              type: 'SYSTEM',
              title: `Brainstorm Reminder · ${assignedDesk.unitCode}`,
              message: `3-minute reminder: Your ${assignedDesk.unitCode} brainstorm session is live now — jump in to pitch and earn +₦5,000.`
            });
            presentEvent(BU_BRAINSTORM_REMINDER_EVENT);
          }, 180000);
          // 5-minute miss window: deduct -₦5,000 if player neither joins from popup nor inbox within 5 mins
          if (brainstormMissTimerRef.current) clearTimeout(brainstormMissTimerRef.current);
          brainstormMissTimerRef.current = setTimeout(() => {
            if (!brainstormPenalizedRef.current) {
              brainstormPenalizedRef.current = true;
              applyWalletEvent('bu_brainstorm_miss', -5000);
              showTimedReaction('You missed the 5-minute brainstorm window (-₦5,000 deducted).', 4800);
            }
          }, 300000);
        } else if (chosen.id === 'work_review_lead') {
          reviewPenalizedRef.current = false;
          const lead = resolveLeadForPlayer(jobTitle, assignedDesk.unitCode);
          pushAgencyNotification({
            type: 'SYSTEM',
            title: `Work Review · ${lead.name}`,
            message: `${lead.name} (${lead.role}) is ready to review your latest work.`
          });
          // 5-minute miss window: deduct -₦5,000 if player neither goes for review from popup nor inbox within 5 mins
          if (reviewMissTimerRef.current) clearTimeout(reviewMissTimerRef.current);
          reviewMissTimerRef.current = setTimeout(() => {
            if (!reviewPenalizedRef.current) {
              reviewPenalizedRef.current = true;
              applyWalletEvent('work_review_miss', -5000);
              showTimedReaction('You missed the 5-minute work review window (-₦5,000 deducted).', 4800);
            }
          }, 300000);
        } else if (chosen.id === 'dry_run_cd') {
          const meta = activeDryRunMetaRef.current;
          pushAgencyNotification({
            type: 'SYSTEM',
            title: `Shola CD · ${meta.brand} ${meta.sessionKind === 'pitch' ? 'Pitch' : 'Presentation'} Dry Run`,
            message: `Shola CD called for a ${meta.brand} ${meta.sessionKind} dry run with your ${assignedDesk.unitCode} team.`
          });
        }
        presentEvent(chosen);
      }
    }, 6000);

    return () => clearInterval(scheduler);
  }, [applyWalletEvent, assignedDesk.deskPos, assignedDesk.unitCode, currentGameDay, jobTitle, markEventFired, presentEvent, pushAgencyNotification, showTimedReaction]);

  // Choreography during arrival walk-in + live seat proximity + 20-min spaced dynamic NPC passing exchanges
  const handleWalkProgress = useCallback(
    (pos: THREE.Vector3, doorOpen: number, isWalking: boolean) => {
      doorOpenRef.current = doorOpen;
      if (isWalking) {
        dwellSinceRef.current = Date.now();
      }

      // Live close-radius check for statutory floating seat icons ("Sit down", "Get to work", "Gist")
      const distToDeskOrSeat = Math.min(
        Math.hypot(pos.x - assignedDesk.deskPos[0], pos.z - assignedDesk.deskPos[2]),
        Math.hypot(pos.x - assignedDesk.seatPos[0], pos.z - assignedDesk.seatPos[2])
      );
      if (!isWalking && shouldWalkInRef.current && distToDeskOrSeat <= 2.85) {
        shouldWalkInRef.current = false;
        setShouldWalkIn(false);
      }
      const isNearSeat = !shouldWalkInRef.current && distToDeskOrSeat <= 2.85;
      if (isNearSeat !== nearAssignedSeatRef.current) {
        nearAssignedSeatRef.current = isNearSeat;
        setNearAssignedSeat(isNearSeat);
        if (!isNearSeat) {
          setIsFirstBUArrival(false);
          setSeatDockAutoHidden(false);
          if (seatDockHideTimerRef.current) clearTimeout(seatDockHideTimerRef.current);
        }
      }

      if (isWalking && shouldWalkInRef.current && !enteredBuildingRef.current && pos.x > -10.8) {
        enteredBuildingRef.current = true;
        setPreset('overview');
        if (
          weekendStatusRef.current !== 'voluntary_weekend' &&
          !firedEventsRef.current.has('welcome_reception')
        ) {
          firedEventsRef.current.add('welcome_reception');
          setActiveEvent(WELCOME_RECEPTION_EVENT);
        }
      }

      // While walking past an NPC, only greet/chat occasionally (20 min cooldown on weekdays; randomized roll + backoff on voluntary weekends)
      if (!shouldWalkInRef.current && !colleagueSpeechRef.current && isWalking) {
        const now = Date.now();
        const isVoluntaryWeekend = weekendStatusRef.current === 'voluntary_weekend';
        const TWENTY_MIN_MS = 20 * 60 * 1000;
        const visibleColleagues = isVoluntaryWeekend
          ? [BU_COLLEAGUES.BU1, BU_COLLEAGUES.BU2]
          : Object.values(BU_COLLEAGUES);
        for (const npc of visibleColleagues) {
          const dist = Math.hypot(pos.x - npc.position[0], pos.z - npc.position[2]);
          if (dist > 2.0) continue;
          if (isVoluntaryWeekend) {
            const cooldownUntil = weekendNpcCooldownUntilRef.current[npc.id] ?? 0;
            if (now < cooldownUntil) continue;
            // Always trigger a random weekend conversation on the very first walk-past of any NPC;
            // apply probabilistic gating on subsequent passes.
            if (!weekendFirstPassTriggeredRef.current) {
              weekendFirstPassTriggeredRef.current = true;
            } else if (!shouldTriggerWeekendNpcChat('pass')) {
              // Skip this pass quietly and back off 25s before rolling again for this NPC
              weekendNpcCooldownUntilRef.current[npc.id] = now + 25000;
              break;
            }
            weekendNpcCooldownUntilRef.current[npc.id] = now + TWENTY_MIN_MS;
          } else {
            const lastGreeted = npcProximityCooldownRef.current[npc.id] ?? 0;
            if (now - lastGreeted < TWENTY_MIN_MS) continue;
            npcProximityCooldownRef.current[npc.id] = now;
          }
          const greeting = isVoluntaryWeekend
            ? pickRandomWeekendPassingGreeting()
            : pickRandomPassingGreeting(npc.id);
          recordOfficeActivity('passing_greeting');
          setPassingGreeting({ npcId: npc.id, ...greeting });
          if (passingGreetingTimerRef.current) clearTimeout(passingGreetingTimerRef.current);
          passingGreetingTimerRef.current = setTimeout(() => {
            setPassingGreeting(null);
          }, isVoluntaryWeekend ? 6000 : 3000);
          break;
        }
      }
    },
    [assignedDesk.deskPos, recordOfficeActivity]
  );

  const handleFirstMove = useCallback(() => {
    // If player takes manual joystick control during an arrival walk-in (e.g. weekend or leave walk-in),
    // immediately exit walk-in lock so seat proximity & office popups work normally.
    if (shouldWalkInRef.current) {
      shouldWalkInRef.current = false;
      setShouldWalkIn(false);
    }
    if (moveTipShownRef.current) return;
    moveTipShownRef.current = true;
    setMoveTipText(
      'Tap any floor spot, desk, or area to walk there — or steer with the joystick & arrow keys.'
    );
    setShowMoveTip(true);
    if (moveTipTimerRef.current) clearTimeout(moveTipTimerRef.current);
    moveTipTimerRef.current = setTimeout(() => {
      setShowMoveTip(false);
    }, 5000);
  }, []);

  // Occasionally and randomly show a brief top-screen navigation & object-interaction tip
  useEffect(() => {
    const TIPS = [
      'Tip: Tap any area, object, or location to move your character there or perform an action.',
      'Tip: Click the Water Dispenser, Snooker Table, or Reception Sofa to see quick floating actions.',
      'Tip: Tap any floor spot — or steer with the joystick & arrow keys — to explore other Business Units.'
    ];
    let outerTimer: ReturnType<typeof setTimeout> | null = null;
    let active = true;

    const scheduleNextTip = () => {
      const delayMs = 150000 + Math.floor(Math.random() * 120000); // 2.5 – 4.5 mins
      outerTimer = setTimeout(() => {
        if (!active) return;
        if (!shouldWalkInRef.current && !activeEventRef.current) {
          const picked = TIPS[Math.floor(Math.random() * TIPS.length)];
          setMoveTipText(picked);
          setShowMoveTip(true);
          if (moveTipTimerRef.current) clearTimeout(moveTipTimerRef.current);
          moveTipTimerRef.current = setTimeout(() => {
            setShowMoveTip(false);
          }, 5500);
        }
        scheduleNextTip();
      }, delayMs);
    };

    scheduleNextTip();
    return () => {
      active = false;
      if (outerTimer) clearTimeout(outerTimer);
    };
  }, []);

  const handleArriveAtBU = useCallback(() => {
    shouldWalkInRef.current = false;
    setShouldWalkIn(false);
    nearAssignedSeatRef.current = true;
    setNearAssignedSeat(true);
    setSeatDockAutoHidden(false);
    setColleagueSpeech(null);
    setActiveObjectPopup(null);
    setActiveEvent(null);
    setDockContext(null);
    const dayKeyNow = gameClockRef.current.dayKey;
    if (dayKeyNow) {
      lastWalkInDayRef.current = dayKeyNow;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('x3m_last_walkin_day', dayKeyNow);
      }
    }
    const alreadyShownToday =
      typeof window !== 'undefined' &&
      Boolean(dayKeyNow) &&
      window.localStorage.getItem('x3m_first_resumption_shown_day') === dayKeyNow;

    if (
      weekendStatusRef.current !== 'voluntary_weekend' &&
      !firstBUArrivalDoneRef.current &&
      !alreadyShownToday
    ) {
      firstBUArrivalDoneRef.current = true;
      if (typeof window !== 'undefined' && dayKeyNow) {
        window.localStorage.setItem('x3m_first_resumption_shown_day', dayKeyNow);
      }
      setIsFirstBUArrival(true);
    } else {
      firstBUArrivalDoneRef.current = true;
      setIsFirstBUArrival(false);
    }
  }, []);

  const selectPreset = useCallback((next: CameraPresetKey) => {
    setFollowPlayer(false);
    setPreset(next);
    setCameraMoveNonce((n) => n + 1);
    setMobileAreaMenuOpen(false);
  }, []);

  const walkToSpot = useCallback(
    (dest: [number, number, number], targetRotY: number, pendingAction: string | null) => {
      const startFrom = seatedState
        ? new THREE.Vector3(...seatedState.standPos)
        : playerPosRef.current;
      const res = findOfficePath(startFrom, new THREE.Vector3(...dest));
      if (!res.valid) return;

      if (shouldWalkInRef.current) {
        shouldWalkInRef.current = false;
        setShouldWalkIn(false);
      }
      setSeatedState(null);
      setActiveProp(null);
      setIsFirstBUArrival(false);
      setColleagueSpeech(null);
      setActiveObjectPopup(null);
      setDockContext(null);
      setDockReaction(null);
      pendingZoneRef.current = null;
      pendingActionRef.current = pendingAction;
      moveSeqRef.current += 1;
      setMoveCommand({
        id: moveSeqRef.current,
        path: res.path,
        destination: res.destination,
        targetRotY
      });
      setDestMarker({ pos: res.destination, active: true });
      setFollowPlayer(true);
    },
    [seatedState]
  );

  const handleSelectInteractiveObject = useCallback(
    (key: InteractiveObjectKey, pos: [number, number, number]) => {
      if (
        weekendStatusRef.current === 'out_of_office' ||
        (isAfterHoursRef.current &&
          weekendStatusRef.current !== 'working' &&
          weekendStatusRef.current !== 'voluntary_weekend')
      ) {
        return;
      }
      dismissOtherPopups('preserve_speech');
      setActiveObjectPopup({ key, pos });
    },
    [dismissOtherPopups]
  );

  const handleSceneClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      // Disable click-to-move when out of office (declined weekend work, or after-hours when not on weekend shift)
      if (
        weekendStatusRef.current === 'out_of_office' ||
        (isAfterHoursRef.current &&
          weekendStatusRef.current !== 'working' &&
          weekendStatusRef.current !== 'voluntary_weekend')
      ) {
        return;
      }
      // R3F `e.delta` measures pointer movement in pixels between down and up; ignore orbit drags
      if (e.delta > 10) return;

      const hitPoint = e.point;
      // Touching anywhere outside the X3M office space/building must not simulate or trigger any action
      if (!isPointInsideOfficeSpace(hitPoint.x, hitPoint.z, hitPoint.y)) return;

      e.stopPropagation();
      const clickedOwnSeat =
        Math.hypot(hitPoint.x - assignedDesk.deskPos[0], hitPoint.z - assignedDesk.deskPos[2]) <= 2.6 ||
        Math.hypot(hitPoint.x - assignedDesk.seatPos[0], hitPoint.z - assignedDesk.seatPos[2]) <= 2.3;

      if (clickedOwnSeat) {
        if (shouldWalkInRef.current) {
          shouldWalkInRef.current = false;
          setShouldWalkIn(false);
        }
        setColleagueSpeech(null);
        setActiveObjectPopup(null);
        setActiveEvent(null);
        setDockContext(null);
        setDockReaction(null);
        setSeatDockAutoHidden(false);
        setIsFirstBUArrival(false);
        pendingActionRef.current = null;
        pendingZoneRef.current = null;
        const playerDistToSeat = Math.min(
          Math.hypot(playerPosRef.current.x - assignedDesk.deskPos[0], playerPosRef.current.z - assignedDesk.deskPos[2]),
          Math.hypot(playerPosRef.current.x - assignedDesk.seatPos[0], playerPosRef.current.z - assignedDesk.seatPos[2])
        );
        nearAssignedSeatRef.current = true;
        setNearAssignedSeat(true);
        if (playerDistToSeat <= 2.85) {
          return;
        }
        walkToSpot(assignedDesk.standPos, assignedDesk.seatRotY, null);
        return;
      }

      const startFrom = seatedState
        ? new THREE.Vector3(...seatedState.standPos)
        : playerPosRef.current;

      const res = findOfficePath(startFrom, hitPoint);
      if (!res.valid) return;

      if (shouldWalkInRef.current) {
        shouldWalkInRef.current = false;
        setShouldWalkIn(false);
      }
      setSeatedState(null);
      setActiveProp(null);
      setIsFirstBUArrival(false);
      setColleagueSpeech(null);
      setActiveObjectPopup(null);
      setDockContext(null);
      setDockReaction(null);
      setSeatDockAutoHidden(false);
      pendingActionRef.current = null;
      pendingZoneRef.current = classifyClickedZone(hitPoint.x, hitPoint.z);
      moveSeqRef.current += 1;
      setMoveCommand({
        id: moveSeqRef.current,
        path: res.path,
        destination: res.destination
      });
      setDestMarker({ pos: res.destination, active: true });
      setFollowPlayer(true);
    },
    [seatedState]
  );

  const handleDestinationReached = useCallback(() => {
    setDestMarker((prev) => (prev ? { ...prev, active: false } : null));
    const pendingAct = pendingActionRef.current;
    pendingActionRef.current = null;

    if (pendingAct === 'get_water' || pendingAct === 'get_coffee' || pendingAct === 'get_water_wellness') {
      const isWater = pendingAct === 'get_water' || pendingAct === 'get_water_wellness';
      const isWellnessWater = pendingAct === 'get_water_wellness';
      setActiveProp(isWater ? 'water' : 'coffee');
      if (isWellnessWater) {
        agencySound.playRefresh();
        adjustAttributes({ energy: 15, mentalHealth: 6 });
      } else {
        adjustAttributes(isWater ? { energy: 7, mentalHealth: 5 } : { energy: 10, creativity: 2 });
      }
      recordOfficeActivity(isWater ? 'rest_water' : 'rest_coffee');
      showTimedReaction(
        isWellnessWater
          ? 'Refreshed with chilled water at the dispenser! (+15 Energy)'
          : isWater
            ? 'Filling your cup with chilled water at the dispenser...'
            : 'Pouring hot Lagos coffee into your mug at the dispenser...',
        3800
      );
      if (actionPropTimerRef.current) clearTimeout(actionPropTimerRef.current);
      actionPropTimerRef.current = setTimeout(() => setActiveProp(null), 3800);
      return;
    }

    if (pendingAct === 'sit_reception') {
      setSeatedState({
        mode: 'sitting',
        seatPos: [-6.8, 0.02, 7.12],
        seatRotY: Math.PI,
        standPos: [-5.35, 0, 6.7]
      });
      adjustAttributes({ energy: 4, mentalHealth: 6 });
      recordOfficeActivity('rest_break');
      showTimedReaction('Seated on the Reception lounge sofa.');
      return;
    }

    if (pendingAct === 'play_snooker' || pendingAct === 'play_snooker_wellness') {
      const isWellness = pendingAct === 'play_snooker_wellness';
      setActiveProp('snooker');
      setSnookerShotNonce((n) => n + 1);
      agencySound.playSnookerShot();

      // Queue 2 follow-up crisp snooker shots so the player visibly plays a multi-shot frame
      snookerFollowupTimersRef.current.forEach((t) => clearTimeout(t));
      snookerFollowupTimersRef.current = [
        setTimeout(() => {
          setSnookerShotNonce((n) => n + 1);
          agencySound.playSnookerShot();
        }, 1750),
        setTimeout(() => {
          setSnookerShotNonce((n) => n + 1);
          agencySound.playSnookerShot();
        }, 3500)
      ];

      if (isWellness) {
        agencySound.playRefresh();
        adjustAttributes({ energy: 15, mentalHealth: 7, communication: 2 });
        showTimedReaction('Crisp snooker shots! You feel energized and refreshed (+15 Energy).', 5200);
      } else {
        adjustAttributes({ energy: 15, mentalHealth: 7, communication: 2 });
        showTimedReaction('Taking crisp break shots on the snooker table! (+15 Energy)', 5000);
      }
      recordOfficeActivity('rest_snooker');
      if (actionPropTimerRef.current) clearTimeout(actionPropTimerRef.current);
      actionPropTimerRef.current = setTimeout(() => setActiveProp(null), 5400);
      return;
    }

    if (pendingAct === 'take_break_seat') {
      setSeatedState({
        mode: 'resting',
        seatPos: assignedDesk.seatPos,
        seatRotY: assignedDesk.seatRotY,
        standPos: assignedDesk.standPos
      });
      showTimedReaction('Resting your head on the desk for a quick recharge...', 7500);
      if (deskBreakTimerRef.current) clearTimeout(deskBreakTimerRef.current);
      deskBreakTimerRef.current = setTimeout(() => {
        setSeatedState({
          mode: 'sitting',
          seatPos: assignedDesk.seatPos,
          seatRotY: assignedDesk.seatRotY,
          standPos: assignedDesk.standPos
        });
        agencySound.playRefresh();
        adjustAttributes({ energy: 15, mentalHealth: 8 });
        recordOfficeActivity('rest_break');
        showTimedReaction('Refreshed and energized after your desk break! (+15 Energy)', 4200);
      }, 7500);
      return;
    }

    if (pendingAct === 'gist_colleague') {
      const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
      const npc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
      npcProximityCooldownRef.current[npc.id] = Date.now();
      setPassingGreeting(null);
      recordOfficeActivity('conversation');
      setColleagueSpeech({
        npc,
        turns:
          weekendStatusRef.current === 'voluntary_weekend'
            ? pickRandomWeekendConversation(npc.id)
            : pickRandomConversation(npc, gameClockRef.current),
        step: 0
      });
      return;
    }

    if (pendingAct === 'lead_work_review' || pendingAct === 'lead_alignment_chat') {
      recordOfficeActivity(
        pendingAct === 'lead_work_review' ? 'meeting_review' : 'meeting_lead_chat'
      );
      const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
      const baseNpc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
      const lead = resolveLeadForPlayer(jobTitle, unitKey);
      const npc = { ...baseNpc, name: lead.name, role: lead.role };
      npcProximityCooldownRef.current[npc.id] = Date.now();
      setPassingGreeting(null);
      setColleagueSpeech({
        npc,
        turns:
          pendingAct === 'lead_work_review'
            ? getLeadReviewConversation(npc, jobTitle, gameClockRef.current)
            : getLeadAlignmentConversation(npc, jobTitle, gameClockRef.current),
        step: 0,
        showReturnToSeat: true
      });
      return;
    }

    if (pendingAct === 'bu_brainstorm_session') {
      recordOfficeActivity('meeting_brainstorm');
      const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
      const baseNpc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
      const lead = resolveLeadForPlayer(jobTitle, unitKey);
      const campaign = pickRandomBrainstormConversation();
      const npc = {
        ...baseNpc,
        name: lead.name,
        role: `${lead.role} · ${campaign.title}`
      };
      npcProximityCooldownRef.current[npc.id] = Date.now();
      setPassingGreeting(null);
      setColleagueSpeech({
        npc,
        turns: campaign.turns,
        step: 0,
        showReturnToSeat: true
      });
      return;
    }

    if (pendingAct === 'bu_dry_run') {
      recordOfficeActivity('meeting_dry_run');
      const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
      const baseNpc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
      const lead = resolveLeadForPlayer(jobTitle, unitKey);
      const meta = activeDryRunMetaRef.current;
      const npc = {
        ...baseNpc,
        name: lead.name,
        role: `${lead.role} · ${meta.brand} ${meta.sessionKind === 'pitch' ? 'Pitch' : 'Presentation'} Dry Run`
      };
      npcProximityCooldownRef.current[npc.id] = Date.now();
      setPassingGreeting(null);
      setColleagueSpeech({
        npc,
        turns: pickRandomDryRunConversation(meta.brand, meta.sessionKind, lead.name),
        step: 0,
        showReturnToSeat: true,
        isBuAlignmentHuddle: true
      });
      return;
    }

    if (pendingAct === 'bu_alignment_huddle') {
      recordOfficeActivity('meeting_alignment');
      const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
      const baseNpc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
      const lead = resolveLeadForPlayer(jobTitle, unitKey);
      const npc = { ...baseNpc, name: lead.name, role: lead.role };
      npcProximityCooldownRef.current[npc.id] = Date.now();
      setPassingGreeting(null);
      setColleagueSpeech({
        npc,
        turns: getBUAlignmentHuddleConversation(npc),
        step: 0,
        isBuAlignmentHuddle: true
      });
      // Alignment lasts max 3 minutes (180,000ms), then pops "Get back to work"
      if (buAlignmentTimerRef.current) clearTimeout(buAlignmentTimerRef.current);
      buAlignmentTimerRef.current = setTimeout(() => {
        finishBuAlignmentHuddle();
      }, 180000);
      return;
    }

    if (pendingAct === 'tgit_center') {
      recordOfficeActivity('meeting_tgit');
      showTimedReaction('TGIT is live! Mingling with the whole X3M crew at the center hub!', 5000);
      return;
    }

    if (pendingAct === 'arrive_seat') {
      nearAssignedSeatRef.current = true;
      setNearAssignedSeat(true);
      return;
    }

    if (pendingAct === 'eat_breakfast' || pendingAct === 'eat_lunch_home' || pendingAct === 'chowdeck_eat_at_desk') {
      const mType =
        pendingAct === 'eat_breakfast'
          ? 'breakfast'
          : pendingAct === 'chowdeck_eat_at_desk'
            ? 'lunch_chowdeck'
            : 'lunch_home';
      setSeatedState({
        mode: 'sitting',
        seatPos: assignedDesk.seatPos,
        seatRotY: assignedDesk.seatRotY,
        standPos: assignedDesk.standPos
      });
      setMealOnDesk(mType);
      setActiveProp('eating');
      adjustAttributes({ energy: 14, mentalHealth: 6 });
      recordOfficeActivity('rest_meal');
      showTimedReaction(
        mType === 'breakfast'
          ? 'Enjoying your breakfast plate at your desk!'
          : mType === 'lunch_chowdeck'
            ? 'Unpacked your Chowdeck order — enjoying lunch at your desk!'
            : 'Enjoying your home-cooked meal at your desk!',
        6500
      );
      if (mealTimerRef.current) clearTimeout(mealTimerRef.current);
      mealTimerRef.current = setTimeout(() => {
        setActiveProp(null);
        setMealOnDesk(null);
      }, 6500);
      return;
    }

    if (pendingAct === 'chowdeck_pickup') {
      // Stepping back in from Chowdeck pickup is NOT first entry of the day
      enteredBuildingRef.current = true;
      firedEventsRef.current.add('welcome_reception');
      firstBUArrivalDoneRef.current = true;
      setIsFirstBUArrival(false);
      showTimedReaction('Chowdeck Rider: "Here\'s your hot order, boss! Enjoy your meal!"', 3200);
      setActiveProp('chowdeck_bag');
      setTimeout(() => {
        setChowdeckArrived(false);
        walkToSpot(assignedDesk.standPos, assignedDesk.seatRotY, 'chowdeck_eat_at_desk');
        setActiveProp('chowdeck_bag');
      }, 1800);
      return;
    }

    // Check assigned seat proximity FIRST so clicking/walking to your own seat always shows "Sit down / Get to work"
    // (including on in-office weekend days when another BU colleague happens to stand nearby).
    const distToMyDesk = Math.min(
      Math.hypot(playerPosRef.current.x - assignedDesk.deskPos[0], playerPosRef.current.z - assignedDesk.deskPos[2]),
      Math.hypot(playerPosRef.current.x - assignedDesk.seatPos[0], playerPosRef.current.z - assignedDesk.seatPos[2])
    );
    const isNearMySeat = distToMyDesk <= 2.85;
    if (isNearMySeat) {
      nearAssignedSeatRef.current = true;
      setNearAssignedSeat(true);
      setSeatDockAutoHidden(false);
      setColleagueSpeech(null);
      setActiveObjectPopup(null);
      setDockContext(null);
      pendingZoneRef.current = null;
      return;
    }
    if (nearAssignedSeatRef.current) {
      nearAssignedSeatRef.current = false;
      setNearAssignedSeat(false);
    }

    // Check if character STOPPED right next to an NPC in another BU -> start varied conversation (random gate on voluntary weekends)
    pendingZoneRef.current = null;
    const isVoluntaryWeekendStop = weekendStatusRef.current === 'voluntary_weekend';
    const myUnit = assignedDesk.unitCode;
    const stopCandidateNpcs = isVoluntaryWeekendStop
      ? [BU_COLLEAGUES.BU1, BU_COLLEAGUES.BU2]
      : Object.values(BU_COLLEAGUES);
    const stoppedNearOtherNpc = stopCandidateNpcs.find(
      (n) =>
        n.unitCode !== myUnit &&
        Math.hypot(playerPosRef.current.x - n.position[0], playerPosRef.current.z - n.position[2]) <= 2.1
    );
    if (stoppedNearOtherNpc) {
      const now = Date.now();
      if (isVoluntaryWeekendStop) {
        const cooldownUntil = weekendNpcCooldownUntilRef.current[stoppedNearOtherNpc.id] ?? 0;
        if (now < cooldownUntil || !shouldTriggerWeekendNpcChat('stop')) {
          weekendNpcCooldownUntilRef.current[stoppedNearOtherNpc.id] = Math.max(cooldownUntil, now + 20000);
        } else {
          weekendNpcCooldownUntilRef.current[stoppedNearOtherNpc.id] = now + 3 * 60 * 1000;
          setPassingGreeting(null);
          setColleagueSpeech({
            npc: stoppedNearOtherNpc,
            turns: pickRandomWeekendConversation(stoppedNearOtherNpc.id),
            step: 0
          });
          return;
        }
      } else {
        npcProximityCooldownRef.current[stoppedNearOtherNpc.id] = now;
        setPassingGreeting(null);
        recordOfficeActivity('conversation');
        setColleagueSpeech({
          npc: stoppedNearOtherNpc,
          turns: pickRandomConversation(stoppedNearOtherNpc, gameClockRef.current),
          step: 0
        });
        return;
      }
    }
  }, [adjustAttributes, assignedDesk, finishBuAlignmentHuddle, jobTitle, recordOfficeActivity, showTimedReaction, walkToSpot]);

  const handleManualMoveStop = useCallback(() => {
    if (shouldWalkInRef.current || colleagueSpeechRef.current) return;
    const distToMyDesk = Math.min(
      Math.hypot(playerPosRef.current.x - assignedDesk.deskPos[0], playerPosRef.current.z - assignedDesk.deskPos[2]),
      Math.hypot(playerPosRef.current.x - assignedDesk.seatPos[0], playerPosRef.current.z - assignedDesk.seatPos[2])
    );
    const isNearMySeat = distToMyDesk <= 2.85;
    if (isNearMySeat) {
      nearAssignedSeatRef.current = true;
      setNearAssignedSeat(true);
      setSeatDockAutoHidden(false);
      return;
    }
    if (nearAssignedSeatRef.current) {
      nearAssignedSeatRef.current = false;
      setNearAssignedSeat(false);
    }
    const isVoluntaryWeekendStop = weekendStatusRef.current === 'voluntary_weekend';
    const myUnit = assignedDesk.unitCode;
    const stopCandidateNpcs = isVoluntaryWeekendStop
      ? [BU_COLLEAGUES.BU1, BU_COLLEAGUES.BU2]
      : Object.values(BU_COLLEAGUES);
    const stoppedNearOtherNpc = stopCandidateNpcs.find(
      (n) =>
        n.unitCode !== myUnit &&
        Math.hypot(playerPosRef.current.x - n.position[0], playerPosRef.current.z - n.position[2]) <= 1.85
    );
    if (stoppedNearOtherNpc) {
      const now = Date.now();
      if (isVoluntaryWeekendStop) {
        const cooldownUntil = weekendNpcCooldownUntilRef.current[stoppedNearOtherNpc.id] ?? 0;
        if (now < cooldownUntil || !shouldTriggerWeekendNpcChat('stop')) {
          weekendNpcCooldownUntilRef.current[stoppedNearOtherNpc.id] = Math.max(cooldownUntil, now + 20000);
          return;
        }
        weekendNpcCooldownUntilRef.current[stoppedNearOtherNpc.id] = now + 3 * 60 * 1000;
      } else {
        npcProximityCooldownRef.current[stoppedNearOtherNpc.id] = now;
      }
      setPassingGreeting(null);
      setDockContext(null);
      recordOfficeActivity('conversation');
      setColleagueSpeech({
        npc: stoppedNearOtherNpc,
        turns: isVoluntaryWeekendStop
          ? pickRandomWeekendConversation(stoppedNearOtherNpc.id)
          : pickRandomConversation(stoppedNearOtherNpc, gameClockRef.current),
        step: 0
      });
    }
  }, [assignedDesk.deskPos, assignedDesk.unitCode, recordOfficeActivity]);

  const handleManualMoveStart = useCallback(() => {
    pendingZoneRef.current = null;
    pendingActionRef.current = null;
    setSeatedState(null);
    setActiveProp(null);
    setColleagueSpeech(null);
    setActiveObjectPopup(null);
    setDestMarker(null);
    setDockContext(null);
    setDockReaction(null);
    setFollowPlayer(true);
  }, []);

  const handleDockAction = useCallback(
    (action: DockActionItem) => {
      if (isFirstBUArrival) {
        setIsFirstBUArrival(false);
      }
      if (action.id === 'sit_desk') {
        setSeatedState({
          mode: 'sitting',
          seatPos: assignedDesk.seatPos,
          seatRotY: assignedDesk.seatRotY,
          standPos: assignedDesk.standPos
        });
        adjustAttributes({ energy: 3, mentalHealth: 2 });
        showTimedReaction('Seated at your desk — ready whenever you are.');
        // Auto-hide the floating seat dock cleanly after max 10 seconds (8s)
        if (seatDockHideTimerRef.current) clearTimeout(seatDockHideTimerRef.current);
        seatDockHideTimerRef.current = setTimeout(() => setSeatDockAutoHidden(true), 8000);
      } else if (action.id === 'work_desk') {
        setSeatedState({
          mode: 'typing',
          seatPos: assignedDesk.seatPos,
          seatRotY: assignedDesk.seatRotY,
          standPos: assignedDesk.standPos
        });
        adjustAttributes({ creativity: 3, criticalThinking: 3, energy: -4 });
        recordOfficeActivity('desk_work');
        showTimedReaction('Locked in at your desk — working on your computer!');
        // Auto-hide the floating seat dock cleanly after max 10 seconds (8s)
        if (seatDockHideTimerRef.current) clearTimeout(seatDockHideTimerRef.current);
        seatDockHideTimerRef.current = setTimeout(() => setSeatDockAutoHidden(true), 8000);
      } else if (action.id === 'gist_desk') {
        const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
        const npc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
        const standX = npc.position[0] + (npc.rotY < 0 ? -0.9 : 0.9);
        const standZ = npc.position[2];
        const faceYaw = Math.atan2(npc.position[0] - standX, npc.position[2] - standZ);
        walkToSpot([standX, npc.position[1], standZ], faceYaw, 'gist_colleague');
      } else if (action.id === 'get_water') {
        walkToSpot([0.66, 0, 4.9], Math.PI / 2, 'get_water');
      } else if (action.id === 'get_coffee') {
        walkToSpot([0.66, 0, 4.9], Math.PI / 2, 'get_coffee');
      } else if (action.id === 'stand_up') {
        setSeatedState(null);
        setDockReaction(null);
        setSeatDockAutoHidden(false);
        if (seatDockHideTimerRef.current) clearTimeout(seatDockHideTimerRef.current);
      } else if (action.reaction) {
        showTimedReaction(action.reaction);
      }
    },
    [adjustAttributes, assignedDesk, isFirstBUArrival, recordOfficeActivity, showTimedReaction, walkToSpot]
  );

  const handleObjectAction = useCallback(
    (actionId: string) => {
      if (actionId === 'get_water') {
        walkToSpot([0.66, 0, 4.9], Math.PI / 2, 'get_water');
      } else if (actionId === 'get_coffee') {
        walkToSpot([0.66, 0, 4.9], Math.PI / 2, 'get_coffee');
      } else if (actionId === 'sit_reception') {
        walkToSpot([-5.35, 0, 6.7], -Math.PI * 0.75, 'sit_reception');
      } else if (actionId === 'play_snooker') {
        walkToSpot([-0.6, 0, -2.42], Math.PI, 'play_snooker');
      }
    },
    [walkToSpot]
  );

  const handleEncounterChoice = useCallback(
    (encounterId: string, optionId: string) => {
      setActiveEvent(null);

      if (encounterId === 'welcome_reception' && !shouldWalkInRef.current) {
        const distToDesk = Math.hypot(
          playerPosRef.current.x - assignedDesk.standPos[0],
          playerPosRef.current.z - assignedDesk.standPos[2]
        );
        if (distToDesk > 1.2) {
          walkToSpot(assignedDesk.standPos, assignedDesk.seatRotY, 'arrive_seat');
        } else {
          setDockContext('my_desk');
        }
        return;
      }

      if (encounterId === 'breakfast_choice' && optionId === 'now') {
        const distToDesk = Math.hypot(
          playerPosRef.current.x - assignedDesk.deskPos[0],
          playerPosRef.current.z - assignedDesk.deskPos[2]
        );
        if (distToDesk <= 2.4) {
          setSeatedState({
            mode: 'sitting',
            seatPos: assignedDesk.seatPos,
            seatRotY: assignedDesk.seatRotY,
            standPos: assignedDesk.standPos
          });
          setMealOnDesk('breakfast');
          setActiveProp('eating');
          adjustAttributes({ energy: 14, mentalHealth: 6 });
          recordOfficeActivity('rest_meal');
          if (mealTimerRef.current) clearTimeout(mealTimerRef.current);
          mealTimerRef.current = setTimeout(() => {
            setActiveProp(null);
            setMealOnDesk(null);
          }, 6500);
        } else {
          walkToSpot(assignedDesk.standPos, assignedDesk.seatRotY, 'eat_breakfast');
        }
        return;
      }

      if (encounterId === 'cd_passing' && optionId === 'busy') {
        setSeatedState({
          mode: 'typing',
          seatPos: assignedDesk.seatPos,
          seatRotY: assignedDesk.seatRotY,
          standPos: assignedDesk.standPos
        });
        return;
      }

      if ((encounterId === 'bu_brainstorm' || encounterId === 'bu_brainstorm_reminder') && optionId === 'join') {
        if (brainstormReminderTimerRef.current) {
          clearTimeout(brainstormReminderTimerRef.current);
          brainstormReminderTimerRef.current = null;
        }
        if (brainstormMissTimerRef.current) {
          clearTimeout(brainstormMissTimerRef.current);
          brainstormMissTimerRef.current = null;
        }
        brainstormPenalizedRef.current = true;
        applyWalletEvent('bu_brainstorm', 5000);
        adjustAttributes({ creativity: 5, criticalThinking: 3, communication: 3, energy: -3 });
        const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
        setBuAlignmentUnit(unitKey);
        const npc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
        const standX = npc.position[0] + (npc.rotY < 0 ? -0.9 : 0.9);
        const standZ = npc.position[2];
        const faceYaw = Math.atan2(npc.position[0] - standX, npc.position[2] - standZ);
        walkToSpot([standX, npc.position[1], standZ], faceYaw, 'bu_brainstorm_session');
        return;
      }

      if ((encounterId === 'bu_brainstorm' || encounterId === 'bu_brainstorm_reminder') && optionId === 'ignore') {
        if (brainstormReminderTimerRef.current) {
          clearTimeout(brainstormReminderTimerRef.current);
          brainstormReminderTimerRef.current = null;
        }
        if (brainstormMissTimerRef.current) {
          clearTimeout(brainstormMissTimerRef.current);
          brainstormMissTimerRef.current = null;
        }
        if (!brainstormPenalizedRef.current) {
          brainstormPenalizedRef.current = true;
          applyWalletEvent('bu_brainstorm_miss', -5000);
          showTimedReaction('Ignored BU brainstorm — ₦5,000 deducted from wallet.', 4200);
        }
        return;
      }

      if (encounterId === 'dry_run_cd' && optionId === 'go_dry_run') {
        adjustAttributes({ creativity: 5, communication: 4, energy: -3 });
        const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
        setBuAlignmentUnit(unitKey);
        const npc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
        const standX = npc.position[0] + (npc.rotY < 0 ? -0.9 : 0.9);
        const standZ = npc.position[2];
        const faceYaw = Math.atan2(npc.position[0] - standX, npc.position[2] - standZ);
        walkToSpot([standX, npc.position[1], standZ], faceYaw, 'bu_dry_run');
        return;
      }

      if (encounterId === 'lead_alignment_chat' && optionId === 'go_chat') {
        const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
        const npc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
        const standX = npc.position[0] + (npc.rotY < 0 ? -0.9 : 0.9);
        const standZ = npc.position[2];
        const faceYaw = Math.atan2(npc.position[0] - standX, npc.position[2] - standZ);
        walkToSpot([standX, npc.position[1], standZ], faceYaw, 'lead_alignment_chat');
        return;
      }

      if (encounterId === 'work_review_lead' && optionId === 'review_now') {
        if (reviewMissTimerRef.current) {
          clearTimeout(reviewMissTimerRef.current);
          reviewMissTimerRef.current = null;
        }
        reviewPenalizedRef.current = true;
        const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
        const npc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
        const standX = npc.position[0] + (npc.rotY < 0 ? -0.9 : 0.9);
        const standZ = npc.position[2];
        const faceYaw = Math.atan2(npc.position[0] - standX, npc.position[2] - standZ);
        walkToSpot([standX, npc.position[1], standZ], faceYaw, 'lead_work_review');
        return;
      }

      if (encounterId === 'work_review_lead' && optionId === 'review_later') {
        if (reviewMissTimerRef.current) {
          clearTimeout(reviewMissTimerRef.current);
          reviewMissTimerRef.current = null;
        }
        if (!reviewPenalizedRef.current) {
          reviewPenalizedRef.current = true;
          applyWalletEvent('work_review_miss', -5000);
          showTimedReaction('Skipped work review — ₦5,000 deducted from wallet.', 4200);
        }
        return;
      }

      if (encounterId === 'bu_alignment') {
        const storageKey = 'x3m_align_misses';
        if (optionId === 'attend') {
          if (typeof window !== 'undefined') window.localStorage.setItem(storageKey, '0');
          applyWalletEvent('bu_alignment_attend', 5000);
          adjustAttributes({ criticalThinking: 4, communication: 3, energy: -3 });
          const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
          setBuAlignmentUnit(unitKey);
          const npc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
          const standX = npc.position[0] + (npc.rotY < 0 ? -0.9 : 0.9);
          const standZ = npc.position[2];
          const faceYaw = Math.atan2(npc.position[0] - standX, npc.position[2] - standZ);
          walkToSpot([standX, npc.position[1], standZ], faceYaw, 'bu_alignment_huddle');
        } else {
          applyWalletEvent('bu_alignment_miss', -5000);
          const prevMisses =
            typeof window !== 'undefined'
              ? parseInt(window.localStorage.getItem(storageKey) || '0', 10) || 0
              : 0;
          const nextMisses = prevMisses + 1;
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(storageKey, nextMisses >= 3 ? '0' : String(nextMisses));
          }
          if (nextMisses >= 3) {
            pushAgencyNotification({
              type: 'HR_NOTICE',
              title: 'Official HR Query',
              message: `Issued for missing 3 consecutive ${assignedDesk.unitCode} Morning Alignment sessions.`,
              payload: {
                kind: 'QUERY',
                playerName: playerName || 'X3M Associate',
                jobTitle: jobTitle || 'Agency Associate',
                businessUnit: unitName || assignedDesk.unitCode,
                category: 'BU_ALIGNMENT',
                missedCount: 3,
                penaltyTotal: 15000,
                issuedDate: new Date().toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric'
                })
              }
            });
          }
        }
        return;
      }

      if (encounterId === 'ceo_walkby' && optionId === 'stay_busy') {
        const distToDesk = Math.hypot(
          playerPosRef.current.x - assignedDesk.deskPos[0],
          playerPosRef.current.z - assignedDesk.deskPos[2]
        );
        if (distToDesk <= 2.4) {
          setSeatedState({
            mode: 'typing',
            seatPos: assignedDesk.seatPos,
            seatRotY: assignedDesk.seatRotY,
            standPos: assignedDesk.standPos
          });
        }
        return;
      }

      if (encounterId === 'tgit_thursday') {
        const storageKey = 'x3m_tgit_misses';
        if (optionId === 'attend_tgit') {
          if (typeof window !== 'undefined') window.localStorage.setItem(storageKey, '0');
          applyWalletEvent('tgit_attend', 5000);
          adjustAttributes({ communication: 6, mentalHealth: 8, energy: 4 });
          setTgitGatheringActive(true);
          setPreset('overview');
          walkToSpot([-0.35, 0, -0.35], 0, 'tgit_center');
          if (tgitTimerRef.current) clearTimeout(tgitTimerRef.current);
          tgitTimerRef.current = setTimeout(() => setTgitGatheringActive(false), 24000);
        } else {
          applyWalletEvent('tgit_miss', -5000);
          const prevMisses =
            typeof window !== 'undefined'
              ? parseInt(window.localStorage.getItem(storageKey) || '0', 10) || 0
              : 0;
          const nextMisses = prevMisses + 1;
          if (typeof window !== 'undefined') {
            window.localStorage.setItem(storageKey, nextMisses >= 3 ? '0' : String(nextMisses));
          }
          if (nextMisses >= 3) {
            pushAgencyNotification({
              type: 'HR_NOTICE',
              title: 'Official HR Query',
              message: 'Issued for missing 3 consecutive TGIT (Thank God It\'s Thursday) sessions.',
              payload: {
                kind: 'QUERY',
                playerName: playerName || 'X3M Associate',
                jobTitle: jobTitle || 'Agency Associate',
                businessUnit: unitName || assignedDesk.unitCode,
                category: 'TGIT',
                missedCount: 3,
                penaltyTotal: 15000,
                issuedDate: new Date().toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric'
                })
              }
            });
          }
        }
        return;
      }

      if (encounterId === 'lunch_time' && optionId === 'brought_food') {
        const distToDesk = Math.hypot(
          playerPosRef.current.x - assignedDesk.deskPos[0],
          playerPosRef.current.z - assignedDesk.deskPos[2]
        );
        if (distToDesk <= 2.4) {
          setSeatedState({
            mode: 'sitting',
            seatPos: assignedDesk.seatPos,
            seatRotY: assignedDesk.seatRotY,
            standPos: assignedDesk.standPos
          });
          setMealOnDesk('lunch_home');
          setActiveProp('eating');
          adjustAttributes({ energy: 14, mentalHealth: 6 });
          recordOfficeActivity('rest_meal');
          if (mealTimerRef.current) clearTimeout(mealTimerRef.current);
          mealTimerRef.current = setTimeout(() => {
            setActiveProp(null);
            setMealOnDesk(null);
          }, 6800);
        } else {
          walkToSpot(assignedDesk.standPos, assignedDesk.seatRotY, 'eat_lunch_home');
        }
        return;
      }

      if (encounterId === 'lunch_time' && optionId === 'order_chowdeck') {
        setActiveProp('phone');
        if (actionPropTimerRef.current) clearTimeout(actionPropTimerRef.current);
        actionPropTimerRef.current = setTimeout(() => {
          setActiveProp(null);
        }, 4200);

        // Order arrives after 2–3 minutes (120–165s) with branded bike & rider at the gate
        if (chowdeckTimerRef.current) clearTimeout(chowdeckTimerRef.current);
        chowdeckDeferCountRef.current = 0;
        const deliveryDelayMs = 120000 + Math.floor(Math.random() * 45000);
        chowdeckTimerRef.current = setTimeout(() => {
          setChowdeckArrived(true);
          presentEvent(CHOWDECK_ARRIVED_EVENT);
        }, deliveryDelayMs);
        return;
      }

      if (encounterId === 'get_back_to_work' && optionId === 'return_seat') {
        walkToSpot(assignedDesk.standPos, assignedDesk.seatRotY, 'arrive_seat');
        return;
      }

      if (encounterId === 'chowdeck_arrived' && optionId === 'go_pickup') {
        if (chowdeckTimerRef.current) clearTimeout(chowdeckTimerRef.current);
        chowdeckDeferCountRef.current = 0;
        setPreset('entrance');
        walkToSpot([-17.2, 0, 5.1], -Math.PI / 2, 'chowdeck_pickup');
        return;
      }

      if (encounterId === 'chowdeck_arrived' && optionId === 'im_coming') {
        if (chowdeckTimerRef.current) clearTimeout(chowdeckTimerRef.current);
        chowdeckDeferCountRef.current += 1;
        if (chowdeckDeferCountRef.current === 1) {
          // First "I'm coming": re-trigger the pickup prompt after 2 minutes (120s)
          showTimedReaction('Chowdeck rider is waiting — buzzing you again in 2 minutes.', 4200);
          chowdeckTimerRef.current = setTimeout(() => {
            presentEvent(CHOWDECK_ARRIVED_EVENT);
          }, 120000);
        } else {
          // Second "I'm coming": rider waits 90 seconds, then leaves
          showTimedReaction('Chowdeck rider will wait 90 seconds before leaving.', 4200);
          chowdeckTimerRef.current = setTimeout(() => {
            chowdeckDeferCountRef.current = 0;
            setChowdeckArrived(false);
            setActiveEvent((curr) => (curr?.id === 'chowdeck_arrived' ? null : curr));
            showTimedReaction('Your Chowdeck rider waited 90 seconds and left with the order.', 5200);
            pushAgencyNotification({
              type: 'SYSTEM',
              title: 'Chowdeck Rider Left',
              message:
                'Your Chowdeck rider waited at the gate after your second "I\'m coming" and left after 90 seconds.'
            });
          }, 90000);
        }
      }
    },
    [
      adjustAttributes,
      applyWalletEvent,
      assignedDesk,
      jobTitle,
      playerName,
      presentEvent,
      pushAgencyNotification,
      recordOfficeActivity,
      showTimedReaction,
      unitName,
      walkToSpot
    ]
  );

  const handleFollowInterrupt = useCallback(() => {
    setFollowPlayer(false);
  }, []);

  // 5-minute expiry window on urgent weekend work call -> deduct ₦20,000 & log in My inbox
  useEffect(() => {
    if (weekendMissTimerRef.current) {
      clearTimeout(weekendMissTimerRef.current);
      weekendMissTimerRef.current = null;
    }
    if (weekendStatus !== 'pending') return;
    const dayKeyNow = weekendDayKey || gameClockRef.current.dayKey;
    const dayLabel = weekendDayName || gameClockRef.current.dayName || 'Weekend';
    weekendMissTimerRef.current = setTimeout(() => {
      if (weekendStatusRef.current !== 'pending') return;
      const storageKey = `x3m_weekend_decision_${dayKeyNow}`;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(storageKey, 'out_of_office');
      }
      setWeekendStatus('out_of_office');
      setWeekendChillAvailable(true);
      setShouldWalkIn(false);
      shouldWalkInRef.current = false;
      setActiveEvent(null);
      setActiveObjectPopup(null);
      setColleagueSpeech(null);
      setDockContext(null);
      applyWalletEvent('weekend_work_miss', -20000);
      pushAgencyNotification({
        type: 'SYSTEM',
        title: `Missed Weekend Work Call · -₦20,000 (${dayLabel})`,
        message: `You did not respond to the urgent weekend client request call for ${dayLabel} within 5 minutes. ₦20,000 has been deducted from your wallet.`
      });
      showTimedReaction(
        'Missed urgent weekend work call — -₦20,000 deducted from your wallet.',
        5400
      );
    }, 5 * 60 * 1000);

    return () => {
      if (weekendMissTimerRef.current) {
        clearTimeout(weekendMissTimerRef.current);
        weekendMissTimerRef.current = null;
      }
    };
  }, [applyWalletEvent, pushAgencyNotification, showTimedReaction, weekendDayKey, weekendDayName, weekendStatus]);

  const handleGoToOfficeWeekend = useCallback(() => {
    const dayKeyNow = weekendDayKey || gameClockRef.current.dayKey;
    if (typeof window !== 'undefined' && dayKeyNow) {
      window.localStorage.setItem(`x3m_weekend_decision_${dayKeyNow}`, 'voluntary_weekend');
    }
    agencySound.playClick();
    dismissOtherPopups();
    // Walk in cleanly from outside through the gate -> front door -> office -> assigned seat
    // without triggering weekday reception welcome or "It's another day to do great stuff!"
    enteredBuildingRef.current = false;
    firstBUArrivalDoneRef.current = true;
    setIsFirstBUArrival(false);
    setSeatedState(null);
    setActiveProp(null);
    setPreset('entrance');
    setWalkKey((k) => k + 1);
    shouldWalkInRef.current = true;
    setShouldWalkIn(true);
    setWeekendChillAvailable(false);
    setWeekendStatus('voluntary_weekend');
    weekendFirstPassTriggeredRef.current = false;
    adjustAttributes({ energy: -15, mentalHealth: -3 });
    showTimedReaction(
      "Heading into the office for a quiet weekend! (-15 Energy) No meetings or walk-ins today.",
      5000
    );
  }, [adjustAttributes, dismissOtherPopups, showTimedReaction, weekendDayKey]);

  const handleWeekendDecision = useCallback(
    (choice: 'agree' | 'refuse') => {
      if (weekendMissTimerRef.current) {
        clearTimeout(weekendMissTimerRef.current);
        weekendMissTimerRef.current = null;
      }
      const dayKeyNow = weekendDayKey || gameClockRef.current.dayKey;
      const storageKey = `x3m_weekend_decision_${dayKeyNow}`;

      if (choice === 'agree') {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(storageKey, 'working');
        }
        setWeekendChillAvailable(false);
        setWeekendStatus('working');
        applyWalletEvent('weekend_work_agree', 20000);
        adjustAttributes({ energy: -35, mentalHealth: -8, creativity: 4, criticalThinking: 3 });
        showTimedReaction(
          'Weekend client shift active! +₦20,000 credited — heavy weekend workload drained -35 Energy.',
          5200
        );
        if (!seatedState) {
          walkToSpot(assignedDesk.standPos, assignedDesk.seatRotY, 'work_seat');
        }
      } else {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(storageKey, 'out_of_office');
        }
        setWeekendStatus('out_of_office');
        setWeekendChillAvailable(true);
        setShouldWalkIn(false);
        shouldWalkInRef.current = false;
        setActiveEvent(null);
        setActiveObjectPopup(null);
        setColleagueSpeech(null);
        setDockContext(null);
        applyWalletEvent('weekend_work_refuse', -10000);
        adjustAttributes({ energy: 35, mentalHealth: 12 });
        showTimedReaction(
          'Weekend rest taken: -₦10,000 deducted, +35 Energy restored. You are out of the office, but you can still attend to pending briefs.',
          5600
        );
      }
    },
    [
      adjustAttributes,
      applyWalletEvent,
      assignedDesk.seatRotY,
      assignedDesk.standPos,
      seatedState,
      showTimedReaction,
      walkToSpot,
      weekendDayKey
    ]
  );

  const handleSubmitPendingBrief = useCallback(
    async (briefId: string, submissionText: string) => {
      const target = pendingBriefs.find((b) => b.id === briefId);
      if (!target) return;

      let score = 84;
      let feedback =
        'Sharp agency thinking! Your deliverable has been logged for your Lead to review ahead of client sign-off.';

      try {
        const res = await fetch('/api/briefs/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            briefTitle: target.title,
            briefDescription: target.description,
            careerTrack: trackName || jobTitle || 'Creative',
            rubric: { originality: 35, strategy: 35, clarity: 30 },
            submissionContent: submissionText
          })
        });
        if (res.ok) {
          const data = (await res.json()) as {
            evaluation?: { score?: number; feedback?: string };
          };
          if (typeof data?.evaluation?.score === 'number') {
            score = data.evaluation.score;
          }
          if (data?.evaluation?.feedback) {
            feedback = data.evaluation.feedback;
          }
        }
      } catch {
        // Graceful fallback if evaluation service is offline
      }

      setPendingBriefs((prev) =>
        prev.map((b) =>
          b.id === briefId ? { ...b, status: 'submitted', score, feedback } : b
        )
      );
      adjustAttributes({ creativity: 4, criticalThinking: 4, communication: 3 });
      recordOfficeActivity('brief_submitted');
      showTimedReaction(`Brief "${target.title}" submitted! Score: ${score}/100.`, 4500);
    },
    [adjustAttributes, jobTitle, pendingBriefs, recordOfficeActivity, showTimedReaction, trackName]
  );

  const isWeekendNow =
    weekendStatus !== 'none' || /saturday|sunday/i.test(liveClockLabel);
  const weekdayCheckInsCount = attendanceRecords.filter(
    (r) => r.status === 'On Time' || r.status === 'Late'
  ).length;
  const elapsedGameDays = Math.max(1, currentGameDay - hiredGameDay + 1);
  const expectedWeekdays = Math.max(1, Math.round(elapsedGameDays * (5 / 7)));
  const attendancePercent = Math.min(
    100,
    Math.round((weekdayCheckInsCount / expectedWeekdays) * 100)
  );

  const todayAttendanceKey = gameClockRef.current.dayKey || `Day ${currentGameDay}`;
  const todayAttendance = attendanceRecords.find((r) => r.dayKey === todayAttendanceKey) ?? null;

  const handleCheckIn = useCallback(() => {
    if (
      weekendStatusRef.current !== 'none' ||
      gameClockRef.current.isWeekend ||
      /saturday|sunday/i.test(gameClockRef.current.dayName)
    ) {
      showTimedReaction('Check-in is only available on weekdays.', 3400);
      return;
    }
    const dayKeyNow = gameClockRef.current.dayKey || `Day ${currentGameDay}`;
    if (attendanceRecords.some((r) => r.dayKey === dayKeyNow)) return;

    const dayNameNow = gameClockRef.current.dayName || 'Monday';
    const timePart = liveClockLabel.split('·')[1]?.trim() || '8:00 AM';
    const minsInDay = gameClockRef.current.hour * 60 + gameClockRef.current.minute;

    const status: 'On Time' | 'Late' = minsInDay > 9 * 60 ? 'Late' : 'On Time';

    const newRecord = {
      dayKey: dayKeyNow,
      dayName: dayNameNow,
      gameDay: currentGameDay,
      checkedInAt: timePart,
      status,
      recordedAtIso: new Date().toISOString()
    };

    setAttendanceRecords((prev) => {
      const updated = [newRecord, ...prev].slice(0, 60);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem('x3m_attendance_records_v1', JSON.stringify(updated));
        } catch {
          // Ignore storage quota issues
        }
      }
      return updated;
    });

    agencySound.playClick();
    recordOfficeCheckIn();
    if (hasEmployeeRecord) {
      fetch('/api/hr/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'check_in',
          dayKey: dayKeyNow,
          dayName: dayNameNow,
          gameDay: currentGameDay,
          checkedInAt: timePart,
          status
        })
      }).catch(() => { });
    }
    showTimedReaction(`Checked in for ${dayNameNow} at ${timePart} · ${status}`, 4200);
    pushAgencyNotification({
      type: 'SYSTEM',
      title: `Attendance Checked In · ${status}`,
      message: `Your attendance for ${dayNameNow} (Day ${currentGameDay}) was recorded at ${timePart} in HR Hub.`
    });
  }, [attendanceRecords, currentGameDay, hasEmployeeRecord, liveClockLabel, pushAgencyNotification, recordOfficeCheckIn, showTimedReaction]);

  const handleOpenCollection = useCallback(
    (focusItemId?: string) => {
      dismissOtherPopups('collection');
      setCollectionFocusId(focusItemId ?? null);
      setCollectionOpen(true);
    },
    [dismissOtherPopups]
  );

  const handleToggleEquipLifestyle = useCallback(
    (item: LifestyleItem) => {
      setEquippedLifestyle((prev) => {
        const isAlreadyEquipped = prev[item.slot] === item.id;
        const next: EquippedLifestyleState = { ...prev };
        if (isAlreadyEquipped) {
          delete next[item.slot];
        } else {
          next[item.slot] = item.id;
        }
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem('x3m_lifestyle_equipped_v1', JSON.stringify(next));
          } catch {
            // Ignore storage quota issues
          }
        }
        agencySound.playClick();
        showTimedReaction(
          isAlreadyEquipped
            ? `Removed ${item.name}.`
            : item.category === 'fashion'
              ? `Now wearing ${item.name}!`
              : item.category === 'vehicles'
                ? `${item.name} parked outside in the office car park!`
                : `Now using ${item.name}!`,
          3800
        );
        return next;
      });
      if (hasEmployeeRecord) {
        fetch('/api/marketplace/equip', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug: item.id })
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data?.equipped && typeof data.equipped === 'object') {
              setEquippedLifestyle(data.equipped as EquippedLifestyleState);
            }
          })
          .catch(() => { });
      }
    },
    [hasEmployeeRecord, showTimedReaction]
  );

  const playerGradeLevelNumber = resolvePlayerGradeLevel(
    liveGradeLevel,
    careerEligibility?.currentLevel
  );

  const handlePurchaseLifestyleItem = useCallback(
    async (item: LifestyleItem) => {
      if (ownedLifestyleIds.includes(item.id)) return;
      if (playerGradeLevelNumber < item.minLevel) {
        showTimedReaction(
          `${item.name} unlocks at L${item.minLevel} (${item.minGradeLabel}).`,
          4000
        );
        return;
      }
      const balanceNow = liveWalletBalance ?? 0;
      if (balanceNow < item.price) {
        showTimedReaction(
          `Insufficient funds for ${item.name} — need ${formatNaira(item.price - balanceNow)} more.`,
          4200
        );
        return;
      }

      let serverBalance: number | null = null;
      if (hasEmployeeRecord) {
        try {
          const res = await fetch('/api/marketplace/purchase', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slug: item.id })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            showTimedReaction(data?.error || `Could not purchase ${item.name}.`, 4200);
            return;
          }
          if (typeof data?.newBalance === 'number') serverBalance = data.newBalance;
          if (data?.transaction) {
            setWalletTransactions((prev) => [data.transaction as WalletTransactionDTO, ...prev].slice(0, 50));
          }
          void refreshWalletFromServer(false);
        } catch {
          showTimedReaction(`Network error while purchasing ${item.name}. Please try again.`, 4200);
          return;
        }
      }

      setLiveWalletBalance((prev) =>
        serverBalance !== null ? serverBalance : Math.max(0, (prev ?? 0) - item.price)
      );
      agencySound.playPenalty();
      setRewardBurst({
        id: Date.now(),
        amount: -item.price,
        label: `Acquired ${item.name}`
      });
      setWalletPulse('debit');
      if (rewardBurstTimerRef.current) clearTimeout(rewardBurstTimerRef.current);
      rewardBurstTimerRef.current = setTimeout(() => {
        setRewardBurst(null);
        setWalletPulse(null);
      }, 3600);

      setOwnedLifestyleIds((prev) => {
        const next = Array.from(new Set([...prev, item.id]));
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem('x3m_lifestyle_owned_v1', JSON.stringify(next));
          } catch {
            // Ignore storage quota issues
          }
        }
        return next;
      });

      showTimedReaction(
        `Congratulations! ${item.name} added to your Lifestyle collection (-${formatNaira(item.price)}).`,
        4800
      );
      pushAgencyNotification({
        type: 'SYSTEM',
        title: `Lifestyle Upgrade · ${item.name}`,
        message: `You purchased ${item.name} (${item.category}) for ${formatNaira(item.price)}.`
      });
    },
    [
      hasEmployeeRecord,
      liveWalletBalance,
      ownedLifestyleIds,
      playerGradeLevelNumber,
      pushAgencyNotification,
      refreshWalletFromServer,
      showTimedReaction
    ]
  );

  const resolvedPlayerLead = resolveLeadForPlayer(jobTitle, assignedDesk.unitCode);
  const fallbackPendingBriefsCount = pendingBriefs.filter((b) => b.status === 'pending').length;
  const pendingBriefsCount =
    hasEmployeeRecord && liveMandatoryPendingCount !== null
      ? liveMandatoryPendingCount
      : fallbackPendingBriefsCount;
  const isOnApprovedLeaveToday = Boolean(
    activeLeave && currentGameDay >= activeLeave.startDay && currentGameDay <= activeLeave.endDay
  );
  const isOnApprovedLeaveTodayRef = useRef<boolean>(isOnApprovedLeaveToday);
  isOnApprovedLeaveTodayRef.current = isOnApprovedLeaveToday;
  const isVoluntaryInOfficeOnLeave = Boolean(
    isOnApprovedLeaveToday && activeLeave?.voluntaryOfficeDay === currentGameDay
  );
  const isLeaveOutOfOffice = isOnApprovedLeaveToday && !isVoluntaryInOfficeOnLeave;

  const cheekyLeaveMessages = [
    'Out of office, phone on DND, and Lagos traffic can wait. Recharge mode fully activated!',
    'Soft life in progress — if it is urgent, tell the client to circle back when your energy bar is 100%.',
    'Currently on leave & unbothered. Enjoy the break — or sneak into the office if you miss the crew!'
  ];
  const activeLeaveCheekyNote = cheekyLeaveMessages[currentGameDay % cheekyLeaveMessages.length];

  const isOutOfOffice =
    isLeaveOutOfOffice ||
    weekendStatus === 'out_of_office' ||
    (isAfterHours && weekendStatus !== 'working' && weekendStatus !== 'voluntary_weekend');

  const checkBriefDeadlineAlerts = useCallback(
    (overview: EmployeeAssessmentOverviewDTO) => {
      if (typeof window === 'undefined') return;
      const now = Date.now();
      for (const b of overview.assignments) {
        if (b.status !== 'PENDING') continue;
        const dueMs = new Date(b.dueAt).getTime();
        if (!Number.isFinite(dueMs)) continue;
        const diffMs = dueMs - now;
        if (diffMs <= 0) {
          const k = `x3m_brief_overdue_${b.assignmentId}`;
          if (window.localStorage.getItem(k) === '1') continue;
          window.localStorage.setItem(k, '1');
          pushAgencyNotification({
            type: 'HR_NOTICE',
            title: `Brief Overdue · ${b.title}`,
            message: `"${b.title}" has passed its deadline. Submit in Client Briefs as soon as possible — late submissions are flagged for review.`
          });
        } else if (diffMs <= 24 * 60 * 60 * 1000) {
          const k = `x3m_brief_24h_reminded_${b.assignmentId}`;
          if (window.localStorage.getItem(k) === '1') continue;
          window.localStorage.setItem(k, '1');
          const hrsLeft = Math.max(1, Math.ceil(diffMs / (60 * 60 * 1000)));
          pushAgencyNotification({
            type: 'SYSTEM',
            title: `Brief Deadline Reminder · ${hrsLeft}h Left`,
            message: `"${b.title}" is due in under 24 hours (~${hrsLeft}h left). Open Client Briefs to submit before it becomes overdue.`
          });
        }
      }
    },
    [pushAgencyNotification]
  );

  // Hydrate live assessment briefs count & aggregate score on mount for signed-in employees
  useEffect(() => {
    if (!hasEmployeeRecord) return;
    let active = true;
    fetch('/api/briefs/assignments')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { overview?: EmployeeAssessmentOverviewDTO } | null) => {
        if (!active || !data?.overview) return;
        const { mandatoryRequired, mandatoryCompleted, aggregateScore } = data.overview.summary;
        setLiveMandatoryPendingCount(Math.max(0, mandatoryRequired - mandatoryCompleted));
        if (typeof aggregateScore === 'number' && mandatoryCompleted > 0) {
          setLivePerformanceScore(aggregateScore);
        }
        checkBriefDeadlineAlerts(data.overview);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [hasEmployeeRecord, checkBriefDeadlineAlerts]);

  const handleLiveBriefOverviewLoaded = useCallback(
    (overview: EmployeeAssessmentOverviewDTO) => {
      const { mandatoryRequired, mandatoryCompleted, aggregateScore } = overview.summary;
      setLiveMandatoryPendingCount(Math.max(0, mandatoryRequired - mandatoryCompleted));
      if (typeof aggregateScore === 'number' && mandatoryCompleted > 0) {
        setLivePerformanceScore(aggregateScore);
      }
      checkBriefDeadlineAlerts(overview);
    },
    [checkBriefDeadlineAlerts]
  );

  const handleBriefAttemptGraded = useCallback(
    (result: BriefAttemptResultDTO, briefTitle: string) => {
      setLivePerformanceScore(result.newPerformanceScore);
      if (typeof result.newWalletBalance === 'number') {
        setLiveWalletBalance(result.newWalletBalance);
      }

      if (result.rewardCredited > 0) {
        setWalletPulse('credit');
        setTimeout(() => setWalletPulse(null), 1500);

        setRewardBurst({
          id: Date.now(),
          amount: result.rewardCredited,
          label: `Brief Completed · ${result.score}%`
        });
        if (rewardBurstTimerRef.current) clearTimeout(rewardBurstTimerRef.current);
        rewardBurstTimerRef.current = setTimeout(() => {
          setRewardBurst(null);
        }, 3200);
      }

      adjustAttributes({
        creativity: result.passed ? 5 : 2,
        criticalThinking: result.passed ? 5 : 2,
        communication: result.passed ? 3 : 1,
        energy: -4
      });
      recordOfficeActivity('brief_graded');

      pushAgencyNotification({
        type: 'HR_NOTICE',
        title: `Brief Graded · ${result.score}% (${briefTitle})`,
        message: result.passed
          ? `${resolvedPlayerLead.name} reviewed your submission for "${briefTitle}" — you scored ${result.score}% (Passed!)${result.rewardCredited > 0 ? ` and earned ₦${result.rewardCredited.toLocaleString()}` : ''}.`
          : `${resolvedPlayerLead.name} reviewed "${briefTitle}" — you scored ${result.score}% (Target: ${result.minRequiredScore}%). ${result.canRetry ? 'You have 1 retry attempt remaining.' : 'All attempts used.'}`
      });

      showTimedReaction(
        result.passed
          ? `Brief passed with ${result.score}%! Aggregate score: ${result.newPerformanceScore}%.`
          : `Brief scored ${result.score}%. ${result.canRetry ? 'Review feedback and retry!' : 'Keep pushing on your next briefs.'}`,
        4800
      );
    },
    [adjustAttributes, pushAgencyNotification, recordOfficeActivity, resolvedPlayerLead.name, showTimedReaction]
  );

  const daysSinceOnboarding = Math.max(0, currentGameDay - hiredGameDay);
  const leaveCycleNow = Math.floor(daysSinceOnboarding / 60);
  const isLeaveEligible = daysSinceOnboarding >= 60 && leaveCycleNow > lastLeaveCycle;
  const daysUntilNextLeave = isLeaveEligible
    ? 0
    : Math.max(1, (Math.max(leaveCycleNow, lastLeaveCycle) + 1) * 60 - daysSinceOnboarding);

  // Step 1 & 2: Fetch live promotion eligibility + HR records whenever HR Hub or Promotion modal opens
  useEffect(() => {
    if ((!careerDrawerOpen && !promotionModalOpen) || !hasEmployeeRecord) return;
    let active = true;
    setEligibilityLoading(true);
    fetch(
      `/api/career/eligibility?attendancePercent=${encodeURIComponent(
        String(attendancePercent)
      )}&engagementScore=${encodeURIComponent(String(officeEngagementScore))}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.eligibility) return;
        setCareerEligibility(data.eligibility);
      })
      .catch(() => { })
      .finally(() => {
        if (active) setEligibilityLoading(false);
      });
    fetch('/api/hr/records')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !Array.isArray(data?.records)) return;
        setHrRecords(data.records);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, [careerDrawerOpen, promotionModalOpen, hasEmployeeRecord, attendancePercent, officeEngagementScore]);

  // Regressive energy depletion if player has not gone on leave for a long time after the 60-day due date
  useEffect(() => {
    if (!hasEmployeeRecord || !isLeaveEligible) return;
    const dueDay = hiredGameDay + (lastLeaveCycle + 1) * 60;
    const daysOverdue = currentGameDay - dueDay;
    if (daysOverdue <= 2) return;

    const timer = setInterval(() => {
      if (
        weekendStatusRef.current === 'out_of_office' ||
        weekendStatusRef.current === 'voluntary_weekend' ||
        (isAfterHoursRef.current && weekendStatusRef.current !== 'working')
      ) {
        return;
      }
      // Regressive burnout: starts at -2 Energy/tick and scales up to -7 Energy/tick the longer leave is ignored
      const drain = -Math.min(7, 2 + Math.floor((daysOverdue - 2) / 3));
      adjustAttributes({ energy: drain, mentalHealth: -1 });
      if (overdueLeaveWarnedCycleRef.current < leaveCycleNow) {
        overdueLeaveWarnedCycleRef.current = leaveCycleNow;
        showTimedReaction(
          `Leave overdue by ${daysOverdue} days — energy is depleting faster! Apply for leave in HR Hub.`,
          5400
        );
      }
    }, 35000);

    return () => clearInterval(timer);
  }, [
    adjustAttributes,
    currentGameDay,
    hasEmployeeRecord,
    isLeaveEligible,
    lastLeaveCycle,
    leaveCycleNow,
    showTimedReaction
  ]);

  const handleInboxAction = useCallback(
    (action: 'attend_brainstorm' | 'go_review') => {
      if (
        weekendStatusRef.current === 'out_of_office' ||
        (isAfterHoursRef.current &&
          weekendStatusRef.current !== 'working' &&
          weekendStatusRef.current !== 'voluntary_weekend')
      ) {
        showTimedReaction('You are currently out of the office.', 3500);
        return;
      }

      dismissOtherPopups();
      const unitKey = (assignedDesk.unitCode as 'BU1' | 'BU2' | 'BU3' | 'BU4') || 'BU2';
      const npc = BU_COLLEAGUES[unitKey] ?? BU_COLLEAGUES.BU2;
      const standX = npc.position[0] + (npc.rotY < 0 ? -0.9 : 0.9);
      const standZ = npc.position[2];
      const faceYaw = Math.atan2(npc.position[0] - standX, npc.position[2] - standZ);

      if (action === 'attend_brainstorm') {
        if (brainstormReminderTimerRef.current) {
          clearTimeout(brainstormReminderTimerRef.current);
          brainstormReminderTimerRef.current = null;
        }
        if (brainstormMissTimerRef.current) {
          clearTimeout(brainstormMissTimerRef.current);
          brainstormMissTimerRef.current = null;
        }
        brainstormPenalizedRef.current = true;
        applyWalletEvent('bu_brainstorm', 5000);
        adjustOfficeEngagement(8);
        adjustAttributes({ creativity: 5, criticalThinking: 3, communication: 3, energy: -3 });
        setBuAlignmentUnit(unitKey);
        walkToSpot([standX, npc.position[1], standZ], faceYaw, 'bu_brainstorm_session');
      } else {
        if (reviewMissTimerRef.current) {
          clearTimeout(reviewMissTimerRef.current);
          reviewMissTimerRef.current = null;
        }
        reviewPenalizedRef.current = true;
        adjustOfficeEngagement(8);
        walkToSpot([standX, npc.position[1], standZ], faceYaw, 'lead_work_review');
      }
    },
    [adjustAttributes, adjustOfficeEngagement, applyWalletEvent, assignedDesk.unitCode, dismissOtherPopups, showTimedReaction, walkToSpot]
  );

  const handleMissedInboxSession = useCallback(
    (kind: 'brainstorm' | 'review') => {
      if (kind === 'brainstorm') {
        if (!brainstormPenalizedRef.current) {
          brainstormPenalizedRef.current = true;
          applyWalletEvent('bu_brainstorm_miss', -5000);
          adjustOfficeEngagement(-10);
          showTimedReaction('Missed brainstorm session (-₦5,000 deducted).', 4500);
        }
      } else {
        if (!reviewPenalizedRef.current) {
          reviewPenalizedRef.current = true;
          applyWalletEvent('work_review_miss', -5000);
          adjustOfficeEngagement(-10);
          showTimedReaction('Missed work review session (-₦5,000 deducted).', 4500);
        }
      }
    },
    [adjustOfficeEngagement, applyWalletEvent, showTimedReaction]
  );

  const handlePromotionCompleted = useCallback(
    (result: PromotionResultDTO) => {
      setPromotionModalOpen(false);
      setLiveJobTitle(result.employee.jobRole.title);
      setLiveGradeLevel(result.employee.jobRole.gradeLevel);
      setLiveSalary(result.approvedSalary);
      setLiveCareerHistories((prev) => [
        {
          id: result.careerHistory.id,
          eventType: result.careerHistory.eventType,
          roleTitleSnapshot: result.careerHistory.roleTitleSnapshot,
          unitNameSnapshot: result.careerHistory.unitNameSnapshot,
          salarySnapshot: result.careerHistory.salarySnapshot,
          effectiveGameDay: result.careerHistory.effectiveGameDay,
          notes: result.careerHistory.notes
        },
        ...prev
      ]);

      agencySound.playReward();
      setRewardBurst({
        id: Date.now(),
        amount: result.approvedSalary,
        label: `Promoted to ${result.employee.jobRole.title}!`
      });
      if (rewardBurstTimerRef.current) clearTimeout(rewardBurstTimerRef.current);
      rewardBurstTimerRef.current = setTimeout(() => {
        setRewardBurst(null);
      }, 3800);

      pushAgencyNotification({
        type: 'HR_NOTICE',
        title: `Promotion Confirmed · ${result.employee.jobRole.title}`,
        message: `Congratulations! Your promotion to ${result.employee.jobRole.title} (${result.employee.jobRole.gradeLevel}) has been approved at ₦${result.approvedSalary.toLocaleString()}/month.`
      });

      showTimedReaction(
        `Promoted to ${result.employee.jobRole.title} at ₦${result.approvedSalary.toLocaleString()}/mo!`,
        5500
      );

      // Refresh eligibility & assign briefs for the new career level
      fetch(
        `/api/career/eligibility?attendancePercent=${encodeURIComponent(
          String(attendancePercent)
        )}&engagementScore=${encodeURIComponent(String(officeEngagementScore))}`
      )
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.eligibility) setCareerEligibility(data.eligibility);
        })
        .catch(() => { });

      fetch('/api/briefs/assignments')
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { overview?: EmployeeAssessmentOverviewDTO } | null) => {
          if (data?.overview) {
            const { mandatoryRequired, mandatoryCompleted } = data.overview.summary;
            setLiveMandatoryPendingCount(Math.max(0, mandatoryRequired - mandatoryCompleted));
          }
        })
        .catch(() => { });
    },
    [pushAgencyNotification, showTimedReaction]
  );

  const handlePromotionRejected = useCallback(
    (info: NegotiationRejectedDTO) => {
      setPromotionModalOpen(false);
      pushAgencyNotification({
        type: 'HR_NOTICE',
        title: `Offer Declined · ${info.targetRoleTitle}`,
        message: `You declined HR's final offer of ₦${info.declinedOffer.toLocaleString()}/mo for ${info.targetRoleTitle}${info.targetGradeLevel ? ` (${info.targetGradeLevel})` : ''}. You remain at your current level (${liveJobTitle || 'Associate'}).`
      });
      showTimedReaction(
        `Offer declined — you remain at ${liveJobTitle || 'your current role'} with no promotion.`,
        4800
      );
    },
    [liveJobTitle, pushAgencyNotification, showTimedReaction]
  );

  const toggleOfficeAudio = useCallback(() => {
    const nextMuted = !audioMuted;
    setAudioMuted(nextMuted);
    agencySound.setMuted(nextMuted);
    if (!nextMuted) {
      agencySound.playClick();
    }
  }, [audioMuted]);

  const startDeskRestAtSeat = useCallback(() => {
    setSeatedState({
      mode: 'resting',
      seatPos: assignedDesk.seatPos,
      seatRotY: assignedDesk.seatRotY,
      standPos: assignedDesk.standPos
    });
    showTimedReaction('Resting your head on the desk for a quick recharge...', 7500);
    if (deskBreakTimerRef.current) clearTimeout(deskBreakTimerRef.current);
    deskBreakTimerRef.current = setTimeout(() => {
      setSeatedState({
        mode: 'sitting',
        seatPos: assignedDesk.seatPos,
        seatRotY: assignedDesk.seatRotY,
        standPos: assignedDesk.standPos
      });
      agencySound.playRefresh();
      adjustAttributes({ energy: 15, mentalHealth: 8 });
      recordOfficeActivity('rest_break');
      showTimedReaction('Refreshed and energized after your desk break! (+15 Energy)', 4200);
    }, 7500);
  }, [adjustAttributes, assignedDesk.seatPos, assignedDesk.seatRotY, assignedDesk.standPos, recordOfficeActivity, showTimedReaction]);

  const handleConfirmWellnessAction = useCallback(
    (action: WellnessActionKey) => {
      dismissOtherPopups();

      if (action === 'snooker') {
        walkToSpot([-1.55, 0, -4.4], Math.PI / 2, 'play_snooker_wellness');
        return;
      }

      if (action === 'drink_water') {
        walkToSpot([0.66, 0, 4.9], Math.PI / 2, 'get_water_wellness');
        return;
      }

      if (action === 'take_walk') {
        setSeatedState(null);
        setActiveProp(null);
        setPreset('entrance');

        // Build smooth path out of the office -> gate -> strolling down the road, around the car park & office environ
        const startFrom = seatedState
          ? new THREE.Vector3(...seatedState.standPos)
          : playerPosRef.current.clone();
        const toGate = findOfficePath(startFrom, new THREE.Vector3(-17.4, 0, 5.4));
        const roadStartZ = 5.4;
        const routeVariant = Math.floor(Math.random() * 3);
        const roadLoopPoints: THREE.Vector3[] =
          routeVariant === 0
            ? [
              // Route A: Down the Lagos road -> south apron beside the car park -> along the front of the car park -> back to gate
              new THREE.Vector3(-20.4, 0, roadStartZ),
              new THREE.Vector3(-20.8, 0, 12.2),
              new THREE.Vector3(-18.2, 0, 16.4),
              new THREE.Vector3(-11.4, 0, 16.6),
              new THREE.Vector3(-2.0, 0, 16.4),
              new THREE.Vector3(-1.4, 0, 11.2),
              new THREE.Vector3(-10.8, 0, 10.6),
              new THREE.Vector3(-18.4, 0, 11.2),
              new THREE.Vector3(-20.4, 0, 5.4)
            ]
            : routeVariant === 1
              ? [
                // Route B: North down the road -> past the Danfo -> loop south to the car park -> back to gate
                new THREE.Vector3(-20.4, 0, roadStartZ),
                new THREE.Vector3(-20.6, 0, -5.8),
                new THREE.Vector3(-21.6, 0, -4.6),
                new THREE.Vector3(-21.2, 0, 14.2),
                new THREE.Vector3(-12.2, 0, 16.5),
                new THREE.Vector3(-4.2, 0, 16.5),
                new THREE.Vector3(-10.6, 0, 11.2),
                new THREE.Vector3(-20.2, 0, 8.2),
                new THREE.Vector3(-20.2, 0, 5.4)
              ]
              : [
                // Route C: Car park & immediate south apron loop -> down the road -> back to gate
                new THREE.Vector3(-20.2, 0, roadStartZ),
                new THREE.Vector3(-18.2, 0, 11.5),
                new THREE.Vector3(-11.2, 0, 10.8),
                new THREE.Vector3(-1.8, 0, 10.8),
                new THREE.Vector3(-1.8, 0, 16.4),
                new THREE.Vector3(-11.5, 0, 16.4),
                new THREE.Vector3(-20.6, 0, 13.8),
                new THREE.Vector3(-21.0, 0, -3.5),
                new THREE.Vector3(-20.2, 0, 5.4)
              ];

        const fullWalkPath = [
          ...(toGate.valid && toGate.path.length > 0 ? toGate.path : [startFrom]),
          ...roadLoopPoints
        ];

        pendingActionRef.current = 'outdoor_walk';
        moveSeqRef.current += 1;
        setMoveCommand({
          id: moveSeqRef.current,
          path: fullWalkPath,
          destination: fullWalkPath[fullWalkPath.length - 1],
          targetRotY: Math.PI / 2
        });
        setFollowPlayer(true);

        // Max 90-second walk tracked purely by the floating loading bar above the character (no timer text)
        const walkDurationMs = 75000 + Math.floor(Math.random() * 15000); // 75s - 90s max
        const walkStartedAt = Date.now();
        setWalkLoadingProgress(0.02);
        if (outdoorWalkIntervalRef.current) clearInterval(outdoorWalkIntervalRef.current);
        outdoorWalkIntervalRef.current = setInterval(() => {
          const ratio = Math.min(1, (Date.now() - walkStartedAt) / walkDurationMs);
          setWalkLoadingProgress(ratio);
          if (ratio >= 1) {
            if (outdoorWalkIntervalRef.current) {
              clearInterval(outdoorWalkIntervalRef.current);
              outdoorWalkIntervalRef.current = null;
            }
            setWalkLoadingProgress(null);
            dismissOtherPopups('walk_complete');
            agencySound.playPopup();
            setWalkCompleteModalOpen(true);
          }
        }, 250);
      }
    },
    [
      assignedDesk.deskPos,
      assignedDesk.seatRotY,
      assignedDesk.standPos,
      dismissOtherPopups,
      seatedState,
      startDeskRestAtSeat,
      walkToSpot
    ]
  );

  const handleReturnFromWalk = useCallback(() => {
    setWalkCompleteModalOpen(false);
    setWalkLoadingProgress(null);
    if (outdoorWalkIntervalRef.current) {
      clearInterval(outdoorWalkIntervalRef.current);
      outdoorWalkIntervalRef.current = null;
    }
    // Returning from an outdoor walk is NOT first entry of the day
    enteredBuildingRef.current = true;
    firedEventsRef.current.add('welcome_reception');
    firstBUArrivalDoneRef.current = true;
    setIsFirstBUArrival(false);
    agencySound.playRefresh();
    adjustAttributes({ energy: 15, mentalHealth: 8 });
    recordOfficeActivity('rest_walk');
    showTimedReaction('Refreshed from your outdoor walk! Heading back to your desk (+15 Energy).', 4800);

    // Walk smoothly from road -> compound gate -> Reception -> BU seat
    const fromGate = findOfficePath(
      new THREE.Vector3(-17.4, 0, 5.4),
      new THREE.Vector3(...assignedDesk.standPos)
    );
    const returnPath = [
      playerPosRef.current.clone(),
      new THREE.Vector3(-17.4, 0, 5.4),
      ...(fromGate.valid && fromGate.path.length > 0
        ? fromGate.path
        : [new THREE.Vector3(...assignedDesk.standPos)])
    ];
    pendingActionRef.current = 'arrive_seat';
    moveSeqRef.current += 1;
    setMoveCommand({
      id: moveSeqRef.current,
      path: returnPath,
      destination: returnPath[returnPath.length - 1],
      targetRotY: assignedDesk.seatRotY
    });
    setFollowPlayer(true);
  }, [adjustAttributes, assignedDesk.seatRotY, assignedDesk.standPos, recordOfficeActivity, showTimedReaction]);

  const formatGameDayWithWeekday = useCallback((dayNum: number) => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const weekday = days[(Math.max(1, dayNum) - 1) % 7];
    return `Day ${dayNum} (${weekday})`;
  }, []);

  const handleSubmitLeaveApplication = useCallback(
    (leaveType: string, days: 2 | 5 | 7, note: string) => {
      const daysPost = Math.max(0, currentGameDay - hiredGameDay);
      const cycle = Math.max(1, Math.floor(daysPost / 60));
      const startDay = currentGameDay + 1;
      const endDay = currentGameDay + days;
      const returnDay = endDay + 1;
      const nextLeave = {
        startDay,
        endDay,
        days,
        leaveType,
        voluntaryOfficeDay: null as number | null
      };

      setLastLeaveCycle(cycle);
      setActiveLeave(nextLeave);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('x3m_last_leave_cycle_60', String(cycle));
        window.localStorage.setItem('x3m_leave_deferred_cycle_60', String(cycle));
        window.localStorage.setItem('x3m_active_leave_v1', JSON.stringify(nextLeave));
      }
      if (hasEmployeeRecord) {
        fetch('/api/hr/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'apply_leave',
            leaveType,
            days,
            currentGameDay
          })
        }).catch(() => { });
      }
      setLeaveModalOpen(false);
      setLeavePromptOpen(false);
      const energyGain = days === 7 ? 75 : days === 5 ? 55 : 35;
      const mentalGain = days === 7 ? 40 : days === 5 ? 30 : 18;
      adjustAttributes({ energy: energyGain, mentalHealth: mentalGain });
      pushAgencyNotification({
        type: 'HR_NOTICE',
        title: `Leave Approved · ${days} Days (${leaveType})`,
        message: `Your ${days}-day ${leaveType} has been approved by ${resolvedPlayerLead.name}. Your leave starts tomorrow on ${formatGameDayWithWeekday(startDay)} and ends on ${formatGameDayWithWeekday(endDay)} (resume on ${formatGameDayWithWeekday(returnDay)}).${note ? ` Handover note: "${note}"` : ''}`
      });
      showTimedReaction(
        `Leave approved! Starts tomorrow (${formatGameDayWithWeekday(startDay)}) through ${formatGameDayWithWeekday(endDay)}.`,
        5600
      );
    },
    [
      adjustAttributes,
      currentGameDay,
      formatGameDayWithWeekday,
      hiredGameDay,
      pushAgencyNotification,
      resolvedPlayerLead.name,
      showTimedReaction
    ]
  );

  const handleComeToOfficeOnLeave = useCallback(() => {
    if (!activeLeave) return;
    const updated = { ...activeLeave, voluntaryOfficeDay: currentGameDay };
    setActiveLeave(updated);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('x3m_active_leave_v1', JSON.stringify(updated));
    }
    if (hasEmployeeRecord) {
      fetch('/api/hr/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'visit_on_leave', currentGameDay })
      }).catch(() => { });
    }
    agencySound.playClick();
    dismissOtherPopups();
    // Walk in cleanly from outside through gate -> front door -> office -> assigned seat
    enteredBuildingRef.current = false;
    firstBUArrivalDoneRef.current = true;
    setIsFirstBUArrival(false);
    setSeatedState(null);
    setActiveProp(null);
    setPreset('entrance');
    setWalkKey((k) => k + 1);
    shouldWalkInRef.current = true;
    setShouldWalkIn(true);
    showTimedReaction(
      'Dropping by the office while on leave! No check-in penalty or forced meetings today.',
      4800
    );
  }, [activeLeave, currentGameDay, dismissOtherPopups, showTimedReaction]);

  const handleDeferLeavePrompt = useCallback(() => {
    const daysPost = Math.max(0, currentGameDay - hiredGameDay);
    const cycle = Math.max(1, Math.floor(daysPost / 60));
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('x3m_leave_deferred_cycle_60', String(cycle));
    }
    if (hasEmployeeRecord) {
      fetch('/api/hr/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'defer_leave', currentGameDay })
      }).catch(() => { });
    }
    setLeavePromptOpen(false);
    showTimedReaction(
      'No problem — your 60-day leave stays open in HR Hub whenever you are ready.',
      4200
    );
  }, [currentGameDay, hiredGameDay, showTimedReaction]);

  return (
    <div className="fixed inset-0 w-full h-full overflow-hidden bg-[#141820] select-none">
      {/* 3D Canvas */}
      {mounted && (
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: CAMERA_PRESETS[preset].pos, fov: 34, near: 0.1, far: 160 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05
          }}
        >
          <color attach="background" args={['#1A1F2B']} />
          <fog attach="fog" args={['#1A1F2B', 50, 96]} />

          <hemisphereLight args={['#EEF4FF', '#C4A88B', 0.88]} />
          <directionalLight
            position={[-16, 20, 14]}
            intensity={1.95}
            color="#FFF3DE"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-22}
            shadow-camera-right={16}
            shadow-camera-top={16}
            shadow-camera-bottom={-14}
            shadow-camera-near={2}
            shadow-camera-far={60}
            shadow-bias={-0.0005}
            shadow-normalBias={0.03}
          />
          <directionalLight position={[14, 10, 12]} intensity={0.55} color="#DCEBFF" />
          <pointLight position={[-6.8, 3.0, 3.2]} intensity={1.35} distance={12} decay={2} color="#FFE4B8" />
          <pointLight position={[3.2, 3.2, -1.5]} intensity={1.15} distance={16} decay={2} color="#FFF4DF" />

          <Environment resolution={128} frames={1}>
            <Lightformer intensity={1.4} position={[-10, 8, 4]} scale={[12, 6, 1]} color="#FFF4E0" />
            <Lightformer intensity={0.9} position={[10, 10, 10]} scale={[10, 6, 1]} color="#E0EEFF" />
            <Lightformer intensity={0.6} position={[0, 12, -8]} scale={[14, 4, 1]} color="#FFFFFF" />
          </Environment>

          <group onClick={handleSceneClick}>
            <ExteriorEnvironment />
            <OfficeArchitecture />
            <ReceptionArea doorOpenRef={doorOpenRef} onSelectObject={handleSelectInteractiveObject} />
            <BusinessUnitsAndHub
              onSelectObject={handleSelectInteractiveObject}
              snookerShotNonce={snookerShotNonce}
            />
          </group>
          <OfficeNPCs
            talkingNpcId={colleagueSpeech?.npc.id ?? null}
            activeTalker={
              colleagueSpeech
                ? {
                  id: colleagueSpeech.npc.id,
                  name: colleagueSpeech.npc.name,
                  role: colleagueSpeech.npc.role
                }
                : null
            }
            passingGreeting={passingGreeting}
            tgitGatheringActive={tgitGatheringActive}
            buAlignmentUnit={buAlignmentUnit}
            playerUnitCode={assignedDesk.unitCode}
            playerJobTitle={jobTitle}
            weekendChillMode={weekendStatus === 'voluntary_weekend'}
          />
          <CreativeDirectorWalkbyNPC active={cdWalkingActive} deskPos={assignedDesk.deskPos} />
          <SteveBabaekoWalkbyNPC active={ceoWalkingActive} anchorPos={ceoAnchorPos} />
          <DeskMealPlate3D deskPos={assignedDesk.deskPos} mealType={mealOnDesk} />
          <EquippedDeskGear3D deskPos={assignedDesk.deskPos} equipped={equippedLifestyle} />
          <EquippedVehicle3D vehicleId={equippedLifestyle.vehicle} />
          <ChowdeckDeliveryScene3D visible={chowdeckArrived} />
          <AssignedDeskIndicator3D deskPos={assignedDesk.deskPos} seatPos={assignedDesk.seatPos} />
          <DestinationMarker3D marker={destMarker} />

          {/* Statutory Floating Seat Actions ("Sit down", "Get to work", "Gist") when in close radius */}
          {clockReady &&
            !isOutOfOffice &&
            weekendStatus !== 'pending' &&
            !briefsModalOpen &&
            !careerDrawerOpen &&
            nearAssignedSeat &&
            !seatDockAutoHidden &&
            !shouldWalkIn &&
            !colleagueSpeech &&
            !activeObjectPopup &&
            !activeEvent &&
            !dockContext && (
              <Html
                position={[
                  assignedDesk.deskPos[0],
                  assignedDesk.deskPos[1] + 2.25,
                  assignedDesk.deskPos[2]
                ]}
                center
                zIndexRange={[32, 0]}
              >
                <FloatingSeatDock
                  isSeatedOrTyping={Boolean(seatedState)}
                  isFirstResumptionArrival={isFirstBUArrival}
                  hideGist={weekendStatus === 'voluntary_weekend'}
                  onAction={handleDockAction}
                />
              </Html>
            )}

          {/* Character-Anchored Pop-Ups (Breakfast, Lunch, Get Back to Work) */}
          {activeEvent &&
            isCharacterAnchoredEvent(activeEvent.id) &&
            !colleagueSpeech &&
            !briefsModalOpen &&
            !careerDrawerOpen &&
            weekendStatus !== 'pending' && (
              <Html position={charPopupPos} center zIndexRange={[38, 0]}>
                <FloatingCharacterEventCard
                  event={activeEvent}
                  onSelect={handleEncounterChoice}
                  onDismiss={() => setActiveEvent(null)}
                />
              </Html>
            )}

          {activeObjectPopup &&
            !briefsModalOpen &&
            !careerDrawerOpen &&
            !colleagueSpeech &&
            !activeEvent &&
            weekendStatus !== 'pending' && (
              <Html position={activeObjectPopup.pos} center zIndexRange={[35, 0]}>
                <FloatingObjectDock
                  objectKey={activeObjectPopup.key}
                  onSelect={handleObjectAction}
                  onClose={() => setActiveObjectPopup(null)}
                />
              </Html>
            )}

          {clockReady && !isOutOfOffice && (
            <OfficePlayerCharacter
              unitCode={unitCode}
              shouldWalkIn={shouldWalkIn}
              walkKey={walkKey}
              moveCommand={moveCommand}
              seatedState={seatedState}
              activeProp={activeProp}
              walkLoadingProgress={walkLoadingProgress}
              appearance={appearance}
              equippedLifestyle={equippedLifestyle}
              playerPosRef={playerPosRef}
              joystickRef={joystickRef}
              onWalkProgress={handleWalkProgress}
              onArrive={handleArriveAtBU}
              onDestinationReached={handleDestinationReached}
              onManualMoveStart={handleManualMoveStart}
              onManualMoveStop={handleManualMoveStop}
              onFirstMove={handleFirstMove}
            />
          )}

          <ContactShadows
            frames={1}
            resolution={256}
            position={[0, 0.015, 0]}
            opacity={0.28}
            scale={32}
            blur={1.8}
            far={4}
          />

          <OrbitControls
            ref={controlsRef}
            target={CAMERA_PRESETS[preset].target}
            enableDamping
            dampingFactor={0.06}
            minDistance={6.5}
            maxDistance={68}
            minPolarAngle={0.26}
            maxPolarAngle={1.24}
          />
          <CameraController
            preset={preset}
            moveNonce={cameraMoveNonce}
            followPlayer={followPlayer}
            playerPosRef={playerPosRef}
            controlsRef={controlsRef}
            onFollowInterrupt={handleFollowInterrupt}
          />
        </Canvas>
      )}

      {/* =====================================================================
          INTEGRATED AGENCY HUD + DASHBOARD ELEMENTS (RESPONSIVE TOP BAR)
          ===================================================================== */}
      <header className="pointer-events-none fixed top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-20 flex flex-col gap-[9px]">
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          {/* Left: Player Identity + Grade + Employment Status */}
          <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-2xl bg-[#11151E]/88 backdrop-blur-xl border border-white/15 shadow-elevation-3 min-w-0">
            <Link
              href="/"
              aria-label="Return to Home"
              title="Return to Home"
              className="shrink-0 flex items-center hover:opacity-85 transition-opacity cursor-pointer"
            >
              <BrandLogo size="sm" variant="light" />
            </Link>
            <div className="h-6 sm:h-7 w-px bg-white/15 hidden sm:block" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="text-xs sm:text-sm font-display font-bold text-white truncate max-w-[110px] sm:max-w-none">
                  {playerName || 'X3M Associate'}
                </span>
                {liveGradeLevel && (
                  <Badge variant="primary" size="sm">
                    {liveGradeLevel}
                  </Badge>
                )}
                {employmentStatus && (
                  <span className="hidden sm:inline-flex">
                    <Badge variant="success" size="sm">
                      {employmentStatus}
                    </Badge>
                  </span>
                )}
              </div>
              <div className="text-[10px] sm:text-[11px] font-body text-white/70 truncate max-w-[140px] sm:max-w-none">
                {jobTitle || 'X3M Ideas HQ'}
                {unitCode ? ` · ${unitCode}` : ''}
                {typeof livePerformanceScore === 'number' ? ` · Score ${Math.round(livePerformanceScore)}%` : ''}
              </div>
            </div>
          </div>

          {/* Center (Desktop): Live Clock, Salary & Wallet Pill + Centered Status Oval */}
          <div className="pointer-events-none hidden md:flex flex-col items-center gap-1.5">
            <div className="pointer-events-auto flex items-center gap-3 px-4 py-2 rounded-2xl bg-[#11151E]/88 backdrop-blur-xl border border-white/15 shadow-elevation-3 text-xs font-body text-white">
              <div className="flex items-center gap-1.5 text-white/80">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                <span>{liveClockLabel}</span>
              </div>
              {typeof salary === 'number' && (
                <>
                  <div className="h-4 w-px bg-white/15" />
                  <div>
                    <span className="text-white/55 mr-1">Salary:</span>
                    <span className="font-display font-bold text-amber-300">
                      ₦{salary.toLocaleString()}/mo
                    </span>
                  </div>
                </>
              )}
              {typeof liveWalletBalance === 'number' && (
                <>
                  <div className="h-4 w-px bg-white/15" />
                  <button
                    type="button"
                    onClick={() => {
                      dismissOtherPopups('wallet_ledger');
                      setWalletLedgerOpen(true);
                      void refreshWalletFromServer(true);
                    }}
                    title="Open Wallet & Transaction Ledger"
                    className={`cursor-pointer hover:opacity-90 transition-all duration-300 ${walletPulse === 'credit'
                      ? 'scale-110 drop-shadow-[0_0_12px_rgba(16,185,129,0.85)]'
                      : walletPulse === 'debit'
                        ? 'scale-95 drop-shadow-[0_0_12px_rgba(244,63,94,0.85)]'
                        : ''
                      }`}
                  >
                    <span className="text-white/55 mr-1">Wallet:</span>
                    <span
                      className={`font-display font-bold underline decoration-dotted underline-offset-4 transition-colors duration-300 ${walletPulse === 'debit' ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                    >
                      ₦{liveWalletBalance.toLocaleString()}
                    </span>
                  </button>
                </>
              )}
            </div>

            {/* Status Oval anchored to the exact horizontal center of Time, Salary & Wallet */}
            {weekendStatus === 'working' && (
              <div className="pointer-events-auto flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#11151E]/92 backdrop-blur-xl border border-amber-400/45 shadow-elevation-3 text-white">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                <span className="text-[11px] font-display font-bold tracking-wide text-amber-200 whitespace-nowrap">
                  Working on Weekend · {weekendDayName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    dismissOtherPopups('briefs');
                    setBriefsModalOpen(true);
                  }}
                  className="ml-1 px-2.5 py-0.5 rounded-full bg-brand-red hover:bg-brand-red/90 text-white text-[10px] font-display font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Briefs ({pendingBriefsCount})
                </button>
              </div>
            )}

            {weekendStatus === 'voluntary_weekend' && (
              <div className="pointer-events-auto flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#11151E]/92 backdrop-blur-xl border border-emerald-400/45 shadow-elevation-3 text-white">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span className="text-[11px] font-display font-bold tracking-wide text-emerald-200 whitespace-nowrap">
                  Weekend · In the Office
                </span>
              </div>
            )}

            {isVoluntaryInOfficeOnLeave && (
              <div className="pointer-events-auto flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#11151E]/92 backdrop-blur-xl border border-teal-400/45 shadow-elevation-3 text-white">
                <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0" />
                <span className="text-[11px] font-display font-bold tracking-wide text-teal-200 whitespace-nowrap">
                  On Leave · Visiting Office
                </span>
              </div>
            )}

            {isOutOfOffice && (
              <div
                className={`pointer-events-auto flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#11151E]/92 backdrop-blur-xl shadow-elevation-3 text-white border ${
                  isLeaveOutOfOffice ? 'border-emerald-400/45' : 'border-indigo-400/45'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isLeaveOutOfOffice ? 'bg-emerald-400' : 'bg-indigo-400'
                  }`}
                />
                <span
                  className={`text-[11px] font-display font-bold tracking-wide whitespace-nowrap ${
                    isLeaveOutOfOffice ? 'text-emerald-200' : 'text-indigo-200'
                  }`}
                >
                  {isLeaveOutOfOffice
                    ? `Currently on leave · Back Day ${(activeLeave?.endDay ?? currentGameDay) + 1}`
                    : 'Out of office - Closed for the day'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    dismissOtherPopups('briefs');
                    setBriefsModalOpen(true);
                  }}
                  className="ml-1 px-2.5 py-0.5 rounded-full bg-brand-red hover:bg-brand-red/90 text-white text-[10px] font-display font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Briefs ({pendingBriefsCount})
                </button>
              </div>
            )}
          </div>

          {/* Right: Sound Toggle, Career/History Drawer Toggle, Email Inbox, Sign Out */}
          <div
            ref={rightControlsRef}
            className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 shrink-0"
          >
            <button
              type="button"
              onClick={toggleOfficeAudio}
              aria-label={audioMuted ? 'Unmute Game Sound' : 'Mute Game Sound'}
              title={audioMuted ? 'Enable Game Sound' : 'Mute Game Sound'}
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#11151E]/88 hover:bg-[#1E2433] backdrop-blur-xl border border-white/15 text-white transition-colors shadow-elevation-2 cursor-pointer"
            >
              {audioMuted ? (
                <VolumeX className="w-4 h-4 text-white/55" />
              ) : (
                <Volume2 className="w-4 h-4 text-amber-400" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setCareerDrawerOpen((o) => {
                  const next = !o;
                  if (next) dismissOtherPopups('career');
                  return next;
                });
              }}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full bg-[#11151E]/88 hover:bg-[#1E2433] backdrop-blur-xl border border-white/15 text-xs font-display font-bold text-white transition-colors shadow-elevation-2 cursor-pointer"
              aria-label="HR Hub"
            >
              <Users className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">HR Hub</span>
              <span className="sm:hidden">HR</span>
            </button>

            <NotificationCenter
              initialNotifications={initialNotifications}
              incomingNotification={incomingNotification}
              onOpenInbox={() => dismissOtherPopups('preserve_speech')}
              onActionFromNotification={(action) => handleInboxAction(action)}
              onMissedSessionExpired={(kind) => handleMissedInboxSession(kind)}
            />
            <LogoutButton className="!px-2.5 sm:!px-3 !text-xs whitespace-nowrap" />
          </div>
        </div>

        {/* Mobile Compact Info Strip: Clock + Salary / Wallet */}
        <div className="pointer-events-auto flex md:hidden items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#11151E]/85 backdrop-blur-xl border border-white/15 text-[11px] font-body text-white/90 shadow-elevation-2">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-amber-400 shrink-0" />
            <span>{liveClockLabel}</span>
          </div>
          <div className="flex items-center gap-2.5">
            {typeof salary === 'number' && (
              <span className="font-display font-bold text-amber-300">
                ₦{salary.toLocaleString()}/mo
              </span>
            )}
            {typeof liveWalletBalance === 'number' && (
              <button
                type="button"
                onClick={() => {
                  dismissOtherPopups('wallet_ledger');
                  setWalletLedgerOpen(true);
                  void refreshWalletFromServer(true);
                }}
                className="font-display font-bold text-emerald-400 underline decoration-dotted underline-offset-2 cursor-pointer"
                title="View Wallet & Transaction Ledger"
              >
                ₦{liveWalletBalance.toLocaleString()}
              </button>
            )}
          </div>
        </div>
        {/* Second Header Row: Left = Energy & Core Attributes + Top-Aligned Weekday Check-In | Right = Lifestyle and Marketplace (same baseline, exact Volume -> Sign Out width) */}
        <div className="mt-0 flex items-start justify-between gap-2.5 flex-wrap">
          <div className="flex items-start justify-start gap-2.5 flex-wrap">
            <PlayerAttributesHUD attributes={attributes} />
            <div className="inline-flex items-center gap-1.5 shrink-0">
              {clockReady && !isOutOfOffice && !isWeekendNow && (
                <button
                  type="button"
                  onClick={todayAttendance ? undefined : handleCheckIn}
                  disabled={Boolean(todayAttendance)}
                  className={`pointer-events-auto inline-flex items-center gap-1.5 h-9 px-3 rounded-2xl backdrop-blur-xl border text-[11px] font-display font-bold shadow-elevation-2 transition-all whitespace-nowrap ${todayAttendance?.status === 'Missed'
                      ? 'bg-rose-500/20 border-rose-400/45 text-rose-200 cursor-default'
                      : todayAttendance
                        ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200 cursor-default'
                        : 'bg-brand-red hover:bg-brand-red/90 border-white/20 text-white active:scale-[0.97] cursor-pointer'
                    }`}
                  title={
                    todayAttendance?.status === 'Missed'
                      ? `Missed check-in for ${todayAttendance.dayName}`
                      : todayAttendance
                        ? `Checked in (${todayAttendance.status} · ${todayAttendance.checkedInAt})`
                        : 'Check in for today’s weekday attendance'
                  }
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {todayAttendance?.status === 'Missed'
                      ? 'Missed'
                      : todayAttendance
                        ? 'Checked In'
                        : 'Check In'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={toggleOfficeAudio}
                aria-label={audioMuted ? 'Unmute Game Sound' : 'Mute Game Sound'}
                title={audioMuted ? 'Enable Game Sound' : 'Mute Game Sound'}
                className="pointer-events-auto inline-flex sm:hidden items-center justify-center w-9 h-9 rounded-full bg-[#11151E]/88 hover:bg-[#1E2433] backdrop-blur-xl border border-white/15 text-white transition-colors shadow-elevation-2 cursor-pointer shrink-0"
              >
                {audioMuted ? (
                  <VolumeX className="w-4 h-4 text-white/55" />
                ) : (
                  <Volume2 className="w-4 h-4 text-amber-400" />
                )}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              dismissOtherPopups('lifestyle');
              setLifestyleOpen(true);
            }}
            style={rightControlsWidth ? { width: `${rightControlsWidth}px` } : undefined}
            className="pointer-events-auto group flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-2xl bg-gradient-to-r from-[#181C2A]/95 via-[#261B23]/95 to-[#181C2A]/95 hover:from-[#202638] hover:via-[#32202B] hover:to-[#202638] backdrop-blur-xl border border-amber-400/45 hover:border-amber-300/80 text-white shadow-[0_8px_24px_-6px_rgba(245,158,11,0.38)] hover:shadow-[0_10px_28px_-4px_rgba(245,158,11,0.52)] transition-all duration-200 cursor-pointer active:scale-[0.98] shrink-0 max-w-full"
            title="Lifestyle and Marketplace (Gadgets, Fashion & Vehicles)"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-xl bg-amber-400/18 border border-amber-300/40 flex items-center justify-center group-hover:scale-110 transition-transform shrink-0">
                <ShoppingBag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              </span>
              <div className="text-left min-w-0">
                <div className="text-[11px] sm:text-xs font-display font-extrabold tracking-wide text-white leading-tight truncate">
                  Lifestyle and Marketplace
                </div>
                <div className="text-[10px] font-body text-white/60 leading-tight truncate">
                  Upgrade your lifestyle
                </div>
              </div>
            </div>
            {ownedLifestyleIds.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/45 text-emerald-200 text-[10px] font-display font-bold leading-none shrink-0">
                {ownedLifestyleIds.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* =====================================================================
          INTEGRATED DASHBOARD PANEL (SLIDE-OVER: CAREER, SALARY, STATUS, HISTORY)
          ===================================================================== */}
      {careerDrawerOpen && (
        <aside
          aria-label="HR Hub"
          className="fixed top-24 sm:top-20 left-3 right-3 sm:left-auto sm:right-4 z-30 w-auto sm:w-[calc(100vw-2rem)] sm:max-w-md max-h-[calc(100vh-13.5rem)] sm:max-h-[calc(100vh-14.5rem)] overflow-y-auto rounded-2xl bg-surface text-foreground border border-outline-variant/60 shadow-elevation-5 p-3.5 sm:p-4 space-y-2.5 animate-in fade-in slide-in-from-right-4 duration-200"
        >
          <div className="flex items-center justify-between pb-2 border-b border-outline-variant/50">
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-display font-extrabold text-foreground truncate">
                {playerName || 'Employee Record'}
              </h2>
              <p className="text-[11px] text-surface-foreground/70 font-body truncate">
                {[liveJobTitle || 'X3M Ideas HQ', unitName ? `${unitName} (${unitCode})` : unitCode]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCareerDrawerOpen(false)}
              aria-label="Close HR Hub"
              className="w-7 h-7 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Compact Career Summary Grid + Employment Status */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/50">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-surface-foreground/60 font-heading">
                <Briefcase className="w-3 h-3 text-primary" />
                <span>Career Track</span>
              </div>
              <div className="text-xs sm:text-sm font-bold font-heading text-foreground mt-0.5 truncate">
                {trackName || 'Agency Track'}
              </div>
              {liveGradeLevel && (
                <div className="mt-1">
                  <Badge variant="primary" size="sm">{liveGradeLevel}</Badge>
                </div>
              )}
            </div>

            <div className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/50">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-surface-foreground/60 font-heading">
                <TrendingUp className="w-3 h-3 text-success" />
                <span>Salary &amp; Wallet</span>
              </div>
              <div className="text-xs sm:text-sm font-bold font-heading text-foreground mt-0.5">
                ₦{(liveSalary ?? 150000).toLocaleString()}/mo
              </div>
              {typeof liveWalletBalance === 'number' && (
                <div className="text-[11px] text-surface-foreground/65 mt-0.5 font-body">
                  Wallet: ₦{liveWalletBalance.toLocaleString()}
                </div>
              )}
            </div>
          </div>

          {/* Compact Employment Status */}
          <div className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-success" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-surface-foreground/70 font-heading">
                Status
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Badge variant="success" size="sm">{employmentStatus || 'ACTIVE'}</Badge>
              {typeof livePerformanceScore === 'number' && (
                <Badge variant="default" size="sm">Score: {Math.round(livePerformanceScore)}%</Badge>
              )}
            </div>
          </div>

          {/* Daily Attendance Check-In Row */}
          <div className="px-3 py-2 rounded-xl bg-surface-container-low border border-outline-variant/50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${todayAttendance ? 'text-emerald-500' : 'text-amber-500'
                  }`}
              />
              <div className="min-w-0">
                <div className="text-[11px] font-display font-bold text-foreground leading-tight">
                  Attendance
                </div>
                <div className="text-[10px] font-body text-surface-foreground/65 truncate">
                  {todayAttendance
                    ? `${todayAttendance.status} · ${todayAttendance.checkedInAt}`
                    : `${attendanceRecords.length} day${attendanceRecords.length === 1 ? '' : 's'} logged`}
                </div>
              </div>
            </div>
            {todayAttendance ? (
              <Badge
                variant={todayAttendance.status === 'Missed' ? 'error' : 'success'}
                size="sm"
              >
                {todayAttendance.status === 'Missed' ? 'Missed' : 'Checked In'}
              </Badge>
            ) : isWeekendNow ? (
              <Badge variant="default" size="sm">
                Weekdays Only
              </Badge>
            ) : (
              <button
                type="button"
                onClick={handleCheckIn}
                className="px-3 py-1 rounded-lg bg-brand-red hover:bg-brand-red/90 active:scale-[0.98] text-white text-[11px] font-display font-bold transition-all cursor-pointer shrink-0 shadow-sm"
              >
                Check In
              </button>
            )}
          </div>

          {/* Quick Actions: Briefs & Leave side-by-side + Career Promotion */}
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  dismissOtherPopups('briefs');
                  setBriefsModalOpen(true);
                }}
                className="p-2.5 rounded-xl bg-brand-red/10 hover:bg-brand-red/15 border border-brand-red/30 flex flex-col items-start gap-1.5 transition-colors cursor-pointer text-left"
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-brand-red shrink-0" />
                  <Badge variant="warning" size="sm">
                    {pendingBriefsCount} Pending
                  </Badge>
                </div>
                <span className="text-[11px] font-display font-bold text-foreground leading-tight">
                  Client Briefs
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  dismissOtherPopups('leave');
                  setLeaveModalOpen(true);
                }}
                className="p-2.5 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/30 flex flex-col items-start gap-1.5 transition-colors cursor-pointer text-left"
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <CalendarCheck2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <Badge variant={isLeaveEligible ? 'success' : 'default'} size="sm">
                    {isLeaveEligible ? 'Eligible' : `In ${daysUntilNextLeave}d`}
                  </Badge>
                </div>
                <span className="text-[11px] font-display font-bold text-foreground leading-tight">
                  Leave (60d)
                </span>
              </button>
            </div>

            {/* Step 1 & 2: Career Promotion & Salary Negotiation Entry Card */}
            <button
              type="button"
              onClick={() => {
                dismissOtherPopups('promotion');
                setPromotionModalOpen(true);
              }}
              className="w-full p-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/15 border border-amber-500/30 space-y-1 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <TrendingUp className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="text-xs font-display font-bold text-foreground truncate">
                    Career Promotion &amp; Salary Negotiation
                  </span>
                </div>
                <Badge
                  variant={
                    eligibilityLoading
                      ? 'default'
                      : careerEligibility?.isEligible
                        ? 'success'
                        : careerEligibility && careerEligibility.nextLevel === null
                          ? 'info'
                          : 'warning'
                  }
                  size="sm"
                >
                  {eligibilityLoading
                    ? 'Checking...'
                    : careerEligibility?.isEligible
                      ? 'Eligible Now'
                      : careerEligibility && careerEligibility.nextLevel === null
                        ? 'Max Level'
                        : 'In Progress'}
                </Badge>
              </div>
              <div className="text-[11px] text-surface-foreground/75 font-body">
                Current: <span className="font-semibold text-foreground">{liveJobTitle || 'Associate'}</span>
                {liveGradeLevel ? ` (${liveGradeLevel})` : ''}
                {careerEligibility?.summary ? ` · ${careerEligibility.summary}` : ''}
              </div>
            </button>
          </div>

          {/* Collapsible Attendance Log Dropdown */}
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/50 overflow-hidden">
            <button
              type="button"
              onClick={() => setAttendanceLogOpen((o) => !o)}
              aria-expanded={attendanceLogOpen}
              className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-surface-container transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-display font-bold uppercase tracking-wider text-surface-foreground/75">
                  Attendance Log
                </span>
                <Badge variant="default" size="sm">
                  {attendanceRecords.length}
                </Badge>
              </div>
              {attendanceLogOpen ? (
                <ChevronUp className="w-4 h-4 text-surface-foreground/65 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-surface-foreground/65 shrink-0" />
              )}
            </button>

            {attendanceLogOpen && (
              <div className="px-3 pb-3 pt-1.5 border-t border-outline-variant/40">
                {attendanceRecords.length === 0 ? (
                  <p className="text-xs text-surface-foreground/60 font-body">
                    No check-ins recorded yet. Tap &ldquo;Check In&rdquo; above to log today&apos;s attendance.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                    {attendanceRecords.map((rec) => (
                      <div
                        key={rec.dayKey}
                        className="flex items-center justify-between gap-2 text-[11px] font-body"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-foreground">{rec.dayName}</span>
                          <span className="text-surface-foreground/60"> · Day {rec.gameDay}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-surface-foreground/65">{rec.checkedInAt}</span>
                          <Badge
                            variant={
                              rec.status === 'On Time'
                                ? 'success'
                                : rec.status === 'Missed'
                                  ? 'error'
                                  : rec.status === 'Late'
                                    ? 'warning'
                                    : 'info'
                            }
                            size="sm"
                          >
                            {rec.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Collapsible Queries & Commendations Dropdown */}
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/50 overflow-hidden">
            <button
              type="button"
              onClick={() => setHrRecordsOpen((o) => !o)}
              aria-expanded={hrRecordsOpen}
              className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-surface-container transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-display font-bold uppercase tracking-wider text-surface-foreground/75">
                  Queries &amp; Commendations
                </span>
                <Badge variant="default" size="sm">
                  {hrRecords.length}
                </Badge>
              </div>
              {hrRecordsOpen ? (
                <ChevronUp className="w-4 h-4 text-surface-foreground/65 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-surface-foreground/65 shrink-0" />
              )}
            </button>

            {hrRecordsOpen && (
              <div className="px-3 pb-3 pt-1.5 border-t border-outline-variant/40">
                {hrRecords.length === 0 ? (
                  <p className="text-xs text-surface-foreground/60 font-body">
                    Clean slate! Score 90%+ on briefs to earn HR Commendations. Repeated missed check-ins trigger formal HR Queries.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {hrRecords.map((rec) => {
                      const isComm = rec.actionType === 'COMMENDATION';
                      return (
                        <div
                          key={rec.id}
                          className="p-2 rounded-lg bg-surface-container border border-outline-variant/40 space-y-1 text-[11px] font-body"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <Badge variant={isComm ? 'success' : 'error'} size="sm">
                              {isComm ? 'Commendation' : rec.actionType.replace(/_/g, ' ')}
                            </Badge>
                            <span className="text-[10px] text-surface-foreground/55">
                              {rec.status}
                            </span>
                          </div>
                          <p className="text-surface-foreground/85 leading-snug whitespace-pre-line">
                            {rec.reason}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Collapsible Career History Timeline Dropdown */}
          <div className="rounded-xl bg-surface-container-low border border-outline-variant/50 overflow-hidden">
            <button
              type="button"
              onClick={() => setCareerHistoryOpen((o) => !o)}
              aria-expanded={careerHistoryOpen}
              className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-surface-container transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-display font-bold uppercase tracking-wider text-surface-foreground/75">
                  Career History Timeline
                </span>
                <Badge variant="default" size="sm">
                  {liveCareerHistories.length}
                </Badge>
              </div>
              {careerHistoryOpen ? (
                <ChevronUp className="w-4 h-4 text-surface-foreground/65 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-surface-foreground/65 shrink-0" />
              )}
            </button>

            {careerHistoryOpen && (
              <div className="px-3 pb-3 pt-1 border-t border-outline-variant/40">
                {liveCareerHistories.length === 0 ? (
                  <p className="text-xs text-surface-foreground/60 font-body">
                    No career history yet.
                  </p>
                ) : (
                  <div className="relative pl-3.5 border-l-2 border-primary/35 space-y-2.5 max-h-40 overflow-y-auto pr-1">
                    {liveCareerHistories.map((entry) => (
                      <div key={entry.id} className="relative">
                        <span className="absolute -left-[19px] top-1.5 w-2.5 h-2.5 rounded-full bg-primary border-2 border-surface" />
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge variant="info" size="sm">
                                {entry.eventType}
                              </Badge>
                              <span className="text-xs font-semibold font-heading text-foreground">
                                {entry.roleTitleSnapshot}
                              </span>
                            </div>
                            {entry.notes && (
                              <p className="text-[11px] text-surface-foreground/70 mt-0.5 font-body">
                                {entry.notes}
                              </p>
                            )}
                          </div>
                          <div className="text-right text-[11px] text-surface-foreground/70 font-body shrink-0">
                            <div className="font-semibold text-foreground">
                              ₦{entry.salarySnapshot.toLocaleString()}/mo
                            </div>
                            <div>
                              {entry.unitNameSnapshot.replace(/^Business Unit\s+/i, 'BU')} · Day{' '}
                              {entry.effectiveGameDay}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* First-Movement & Occasional Top-Center Navigation/Action Hint (positioned cleanly below Weekend Shift / Out-of-Office pill so they never overlap) */}
      {showMoveTip &&
        weekendStatus !== 'pending' &&
        !briefsModalOpen &&
        !careerDrawerOpen &&
        !activeEvent &&
        !colleagueSpeech &&
        !activeObjectPopup &&
        !dockContext && (
          <div
            role="status"
            className={`pointer-events-none fixed ${weekendStatus === 'working' || isOutOfOffice
              ? 'top-[8.6rem] sm:top-[7.8rem]'
              : 'top-[5.8rem] md:top-[4.75rem]'
              } left-1/2 -translate-x-1/2 z-30 max-w-[92vw] px-4 py-2 rounded-full bg-[#0B0F19]/92 backdrop-blur-xl border border-amber-400/35 text-[11px] sm:text-xs font-display font-semibold text-white text-center shadow-elevation-4 animate-in fade-in slide-in-from-top-2 duration-200`}
          >
            {moveTipText}
          </div>
        )}

      {/* =====================================================================
          COLLEAGUE SPEECH BOX (WHEN GISTING WITH BU COLLEAGUE NPC)
          ===================================================================== */}
      {colleagueSpeech && (
        <div
          role="dialog"
          aria-label={`Conversation with ${colleagueSpeech.npc.name}`}
          className="pointer-events-auto fixed top-[6.8rem] sm:top-20 right-3 sm:right-6 z-40 w-[calc(100vw-1.5rem)] sm:w-full max-w-sm rounded-2xl bg-[#131722]/95 backdrop-blur-xl border border-rose-400/35 p-4 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-display font-bold text-white">
                {colleagueSpeech.npc.name}
              </div>
              <div className="text-[10px] font-display font-semibold uppercase tracking-wider text-amber-400">
                {colleagueSpeech.npc.role}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setColleagueSpeech(null);
                setBuAlignmentUnit(null);
              }}
              aria-label="Close conversation"
              className="text-white/50 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-2.5 space-y-2">
            {colleagueSpeech.turns
              .slice(colleagueSpeech.step * 2, colleagueSpeech.step * 2 + 2)
              .map((turn, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl px-3 py-2 text-xs font-body leading-relaxed ${turn.speaker === 'player'
                    ? 'bg-white/[0.08] text-amber-200 border border-white/10'
                    : 'bg-rose-500/15 text-white/95 border border-rose-400/25'
                    }`}
                >
                  <span className="block text-[9px] font-display font-bold uppercase tracking-wider opacity-75 mb-0.5">
                    {turn.speaker === 'player' ? playerName || 'You' : colleagueSpeech.npc.name}
                  </span>
                  {turn.text}
                </div>
              ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            {(colleagueSpeech.step + 1) * 2 < colleagueSpeech.turns.length && (
              <button
                type="button"
                onClick={() =>
                  setColleagueSpeech((prev) => (prev ? { ...prev, step: prev.step + 1 } : null))
                }
                className="px-3 py-1.5 rounded-xl bg-brand-gradient-primary text-white text-[11px] font-display font-bold cursor-pointer shadow-sm"
              >
                Continue
              </button>
            )}
            {colleagueSpeech.isBuAlignmentHuddle ? (
              <button
                type="button"
                onClick={finishBuAlignmentHuddle}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#11151E] text-[11px] font-display font-bold cursor-pointer shadow-sm"
              >
                Finish alignment
              </button>
            ) : colleagueSpeech.showReturnToSeat ? (
              <button
                type="button"
                onClick={() => {
                  setColleagueSpeech(null);
                  setBuAlignmentUnit(null);
                  setSeatDockAutoHidden(false);
                  walkToSpot(assignedDesk.standPos, assignedDesk.seatRotY, 'arrive_seat');
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#11151E] text-[11px] font-display font-bold cursor-pointer shadow-sm"
              >
                Return to my seat
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setColleagueSpeech(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white/85 text-[11px] font-display font-semibold cursor-pointer"
              >
                Wrap up
              </button>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          CIRCULAR AREA ACTION DOCK + TRANSLUCENT DIRECTION JOYSTICK
          ===================================================================== */}
      {!colleagueSpeech && (
        <AreaActionDock
          context={dockContext}
          isSeatedOrTyping={Boolean(seatedState)}
          isFirstResumptionArrival={isFirstBUArrival}
          reactionText={dockReaction}
          onAction={handleDockAction}
          onClose={() => {
            setDockContext(null);
            setDockReaction(null);
            setIsFirstBUArrival(false);
          }}
        />
      )}

      {!isOutOfOffice && (
        <VirtualJoystick vectorRef={joystickRef} onEngage={handleFirstMove} />
      )}

      {/* =====================================================================
          ORGANIC TIMED & RANDOM OFFICE POPUPS (NON-CHARACTER-ANCHORED)
          ===================================================================== */}
      {!dockContext &&
        !colleagueSpeech &&
        !briefsModalOpen &&
        !careerDrawerOpen &&
        !activeObjectPopup &&
        weekendStatus !== 'pending' &&
        (!activeEvent || !isCharacterAnchoredEvent(activeEvent.id)) && (
          <AgencyDailyEncounters
            activeEvent={activeEvent}
            onOptionSelected={handleEncounterChoice}
            onDismiss={() => setActiveEvent(null)}
          />
        )}

      {/* =====================================================================
          DESKTOP BOTTOM CAMERA PRESETS
          ===================================================================== */}
      <nav
        aria-label="Office Area Views"
        className="hidden md:flex fixed bottom-4 left-1/2 -translate-x-1/2 z-40 items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-[#0B0F19]/95 backdrop-blur-xl border border-white/25 ring-1 ring-amber-400/20 shadow-2xl max-w-[96vw]"
      >
        <Camera className="w-4 h-4 text-amber-400 ml-1 mr-0.5 shrink-0" />
        {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => {
          const active = preset === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => selectPreset(key)}
              className={`px-3 py-1.5 rounded-full text-xs font-display font-bold whitespace-nowrap transition-all cursor-pointer ${active
                ? 'bg-brand-gradient-primary text-white shadow-elevation-2'
                : 'text-white/85 hover:text-white hover:bg-white/15'
                }`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          );
        })}
        <div className="h-4 w-px bg-white/20 mx-0.5" />
        <button
          type="button"
          onClick={() => selectPreset('overview')}
          title="Reset Camera"
          aria-label="Reset Camera"
          className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </nav>

      {/* =====================================================================
          MOBILE COMPACT AREA DROPDOWN BAR
          ===================================================================== */}
      <nav
        ref={mobileAreaMenuRef}
        aria-label="Mobile Office Area Views"
        className="flex md:hidden fixed bottom-3 left-3 right-3 z-40 items-center gap-2"
      >
        <div className="relative flex-1 min-w-0">
          {mobileAreaMenuOpen && (
            <div
              role="menu"
              aria-label="Select Office Area"
              className="absolute bottom-full left-0 right-0 mb-2 p-2 rounded-2xl bg-[#0B0F19]/96 backdrop-blur-xl border border-white/25 ring-1 ring-amber-400/20 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-150"
            >
              {/* Top primary button: Entire Building */}
              <button
                type="button"
                role="menuitem"
                onClick={() => selectPreset('overview')}
                className={`w-full px-3 py-2 rounded-xl text-xs font-display font-bold text-left flex items-center justify-between transition-all cursor-pointer ${preset === 'overview'
                  ? 'bg-brand-gradient-primary text-white shadow-elevation-1'
                  : 'bg-white/10 text-white hover:bg-white/15'
                  }`}
              >
                <span>{CAMERA_PRESETS.overview.label}</span>
                <span className="text-[10px] opacity-80">Full View</span>
              </button>

              {/* Compact 2-column grid for remaining areas so dropdown stays short */}
              <div className="grid grid-cols-2 gap-1.5 mt-1.5">
                {(['entrance', 'reception', 'bu1', 'bu2', 'bu3', 'bu4'] as CameraPresetKey[]).map((key) => {
                  const active = preset === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="menuitem"
                      onClick={() => selectPreset(key)}
                      className={`px-2.5 py-2 rounded-xl text-xs font-display font-bold text-left truncate transition-all cursor-pointer ${active
                        ? 'bg-brand-gradient-primary text-white shadow-elevation-1'
                        : 'bg-white/[0.06] text-white/85 hover:bg-white/15'
                        }`}
                    >
                      {CAMERA_PRESETS[key].label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileAreaMenuOpen((o) => !o)}
            aria-expanded={mobileAreaMenuOpen}
            aria-haspopup="menu"
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-full bg-[#0B0F19]/95 backdrop-blur-xl border border-white/25 ring-1 ring-amber-400/20 shadow-2xl text-xs font-display font-bold text-white cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Camera className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{CAMERA_PRESETS[preset].label}</span>
            </span>
            {mobileAreaMenuOpen ? (
              <ChevronDown className="w-4 h-4 text-white/75 shrink-0" />
            ) : (
              <ChevronUp className="w-4 h-4 text-white/75 shrink-0" />
            )}
          </button>
        </div>

        <div className="flex items-center px-1.5 py-1.5 rounded-full bg-[#0B0F19]/95 backdrop-blur-xl border border-white/25 shadow-2xl shrink-0">
          <button
            type="button"
            onClick={() => selectPreset('overview')}
            title="Reset Camera"
            aria-label="Reset Camera"
            className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </nav>

      {/* =====================================================================
          WEEKEND CLIENT WORK MODAL (TOP OF SCREEN ON SATURDAY / SUNDAY)
          ===================================================================== */}
      {weekendStatus === 'pending' && (
        <WeekendWorkModal
          dayName={weekendDayName}
          leadName={resolvedPlayerLead.name}
          leadRole={resolvedPlayerLead.role}
          unitCode={assignedDesk.unitCode}
          onAgree={() => handleWeekendDecision('agree')}
          onRefuse={() => handleWeekendDecision('refuse')}
        />
      )}

      {/* Mobile-Only Top-Center Oval Status Pills (Desktop renders them directly centered under Time, Salary & Wallet) */}
      {weekendStatus === 'working' && (
        <div className="md:hidden fixed top-[5.6rem] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#11151E]/92 backdrop-blur-xl border border-amber-400/45 shadow-elevation-3 text-white">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
          <span className="text-[11px] font-display font-bold tracking-wide text-amber-200 whitespace-nowrap">
            Working on Weekend · {weekendDayName}
          </span>
          <button
            type="button"
            onClick={() => {
              dismissOtherPopups('briefs');
              setBriefsModalOpen(true);
            }}
            className="ml-1 px-2.5 py-0.5 rounded-full bg-brand-red hover:bg-brand-red/90 text-white text-[10px] font-display font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Briefs ({pendingBriefsCount})
          </button>
        </div>
      )}

      {/* Top-Center Oval Status Pill: Voluntary Weekend Visit (Mobile only) */}
      {weekendStatus === 'voluntary_weekend' && (
        <div className="md:hidden fixed top-[5.6rem] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#11151E]/92 backdrop-blur-xl border border-emerald-400/45 shadow-elevation-3 text-white">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          <span className="text-[11px] font-display font-bold tracking-wide text-emerald-200 whitespace-nowrap">
            Weekend · In the Office
          </span>
        </div>
      )}

      {/* Left-Hand-Side Cheeky On-Leave Card ("Currently on leave" + "Come into the office") */}
      {isLeaveOutOfOffice &&
        activeLeave &&
        !briefsModalOpen &&
        !careerDrawerOpen &&
        !promotionModalOpen &&
        !lifestyleOpen &&
        !collectionOpen &&
        !leaveModalOpen && (
          <div className="fixed left-4 sm:left-6 bottom-24 sm:bottom-28 z-30 w-[250px] sm:w-[270px] p-4 rounded-2xl bg-[#11151E]/94 backdrop-blur-xl border border-emerald-400/40 shadow-elevation-3 text-white">
            <p className="text-[10px] font-display font-bold uppercase tracking-[0.14em] text-emerald-300/95">
              {activeLeave.leaveType} · Day {currentGameDay - activeLeave.startDay + 1} of {activeLeave.days}
            </p>
            <h3 className="mt-1 text-base font-display font-extrabold tracking-tight text-white">
              Currently on leave
            </h3>
            <p className="mt-1 text-[11px] leading-relaxed text-white/75">
              {activeLeaveCheekyNote}
            </p>
            <p className="mt-1.5 text-[10px] font-body text-emerald-300/80">
              Returns {formatGameDayWithWeekday(activeLeave.endDay + 1)}
            </p>
            <button
              type="button"
              onClick={handleComeToOfficeOnLeave}
              className="mt-3 w-full py-2 px-3 rounded-xl bg-brand-red hover:bg-brand-red/90 active:scale-[0.98] text-white text-xs font-display font-bold tracking-wide transition-all cursor-pointer shadow-sm"
            >
              Come into the office
            </button>
          </div>
        )}

      {/* Left-Hand-Side Chill Weekend Card ("It's the weekend" / "Go to the office") */}
      {!isLeaveOutOfOffice &&
        weekendChillAvailable &&
        weekendStatus !== 'voluntary_weekend' &&
        weekendStatus !== 'working' &&
        weekendStatus !== 'pending' &&
        !briefsModalOpen &&
        !careerDrawerOpen &&
        !promotionModalOpen &&
        !lifestyleOpen &&
        !collectionOpen &&
        !leaveModalOpen && (
          <div className="fixed left-4 sm:left-6 bottom-24 sm:bottom-28 z-30 w-[235px] sm:w-[250px] p-4 rounded-2xl bg-[#11151E]/92 backdrop-blur-xl border border-white/15 shadow-elevation-3 text-white">
            <p className="text-[10px] font-display font-bold uppercase tracking-[0.14em] text-amber-300/90">
              {weekendDayName}
            </p>
            <h3 className="mt-1 text-base font-display font-extrabold tracking-tight text-white">
              It&apos;s the weekend
            </h3>
            <p className="mt-1 text-[11px] leading-relaxed text-white/65">
              Out of the office right now. Rest up, or drop by the office anytime on your own terms.
            </p>
            <button
              type="button"
              onClick={handleGoToOfficeWeekend}
              className="mt-3 w-full py-2 px-3 rounded-xl bg-brand-red hover:bg-brand-red/90 active:scale-[0.98] text-white text-xs font-display font-bold tracking-wide transition-all cursor-pointer shadow-sm"
            >
              Go to the office
            </button>
          </div>
        )}

      {isOutOfOffice && (
        <div
          className={`md:hidden fixed top-[5.6rem] left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#11151E]/92 backdrop-blur-xl shadow-elevation-3 text-white border ${
            isLeaveOutOfOffice ? 'border-emerald-400/45' : 'border-indigo-400/45'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isLeaveOutOfOffice ? 'bg-emerald-400' : 'bg-indigo-400'
            }`}
          />
          <span
            className={`text-[11px] font-display font-bold tracking-wide whitespace-nowrap ${
              isLeaveOutOfOffice ? 'text-emerald-200' : 'text-indigo-200'
            }`}
          >
            {isLeaveOutOfOffice
              ? `Currently on leave · Back Day ${(activeLeave?.endDay ?? currentGameDay) + 1}`
              : 'Out of office - Closed for the day'}
          </span>
          <button
            type="button"
            onClick={() => {
              dismissOtherPopups('briefs');
              setBriefsModalOpen(true);
            }}
            className="ml-1 px-2.5 py-0.5 rounded-full bg-brand-red hover:bg-brand-red/90 text-white text-[10px] font-display font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            Briefs ({pendingBriefsCount})
          </button>
        </div>
      )}

      {/* Client Briefs Modal — Live Database Assessment Engine for Signed-In Employees */}
      {briefsModalOpen &&
        (hasEmployeeRecord ? (
          <LiveBriefsModal
            leadName={resolvedPlayerLead.name}
            leadRole={resolvedPlayerLead.role}
            onOverviewLoaded={handleLiveBriefOverviewLoaded}
            onAttemptGraded={handleBriefAttemptGraded}
            onClose={() => setBriefsModalOpen(false)}
          />
        ) : (
          <PendingBriefsModal
            briefs={pendingBriefs}
            careerTrack={trackName || jobTitle || 'X3M Creative'}
            onClose={() => setBriefsModalOpen(false)}
            onSubmitBrief={handleSubmitPendingBrief}
          />
        ))}

      {/* Sensual Animated Money Reward Burst Overlay */}
      <RewardBurstOverlay burst={rewardBurst} />

      {/* Bottom-Left Wellness Quick Dock (Play Snooker, Drink Water, Take a Walk) — hidden whenever any popup modal is active to avoid overlap */}
      {!isOutOfOffice &&
        weekendStatus !== 'pending' &&
        !activeEvent &&
        !wellnessModalAction &&
        !briefsModalOpen &&
        !careerDrawerOpen &&
        !promotionModalOpen &&
        !lifestyleOpen &&
        !collectionOpen &&
        !leaveModalOpen &&
        !leavePromptOpen &&
        !walkCompleteModalOpen &&
        !colleagueSpeech && (
          <WellnessQuickDock
            disabled={typeof walkLoadingProgress === 'number'}
            onSelect={(action) => {
              dismissOtherPopups('preserve_speech');
              setWellnessModalAction(action);
            }}
          />
        )}

      {/* Wellness Action Confirmation Modal */}
      {wellnessModalAction && (
        <WellnessActionModal
          action={wellnessModalAction}
          onConfirm={handleConfirmWellnessAction}
          onClose={() => setWellnessModalAction(null)}
        />
      )}

      {/* Outdoor Walk Complete Modal ("Head back to the office") */}
      {walkCompleteModalOpen && <ReturnFromWalkModal onReturn={handleReturnFromWalk} />}

      {/* 45-Day Leave Milestone Prompt ("Apply for Leave" or "Not Ready for Leave") */}
      {leavePromptOpen && !leaveModalOpen && weekendStatus !== 'pending' && (
        <LeaveEligibilityPromptModal
          currentDay={currentGameDay}
          onApplyNow={() => {
            dismissOtherPopups('leave');
            setLeaveModalOpen(true);
          }}
          onNotReady={handleDeferLeavePrompt}
        />
      )}

      {/* 45-Day Leave Application Modal (2 / 5 / 7 Days) */}
      {leaveModalOpen && (
        <LeaveApplicationModal
          currentDay={currentGameDay}
          eligible={isLeaveEligible}
          daysUntilNext={daysUntilNextLeave}
          leadName={resolvedPlayerLead.name}
          onSubmit={handleSubmitLeaveApplication}
          onClose={() => setLeaveModalOpen(false)}
        />
      )}

      {/* Career Promotion & Interactive Salary Negotiation Modal */}
      {promotionModalOpen && (
        <CareerPromotionModal
          currentRoleTitle={liveJobTitle || 'Associate'}
          currentGradeLevel={liveGradeLevel || 'Ignite'}
          currentSalary={liveSalary ?? 150000}
          eligibility={careerEligibility}
          loading={eligibilityLoading}
          pendingMandatoryBriefsCount={pendingBriefsCount}
          attendancePercent={attendancePercent}
          onPromoted={handlePromotionCompleted}
          onRejected={handlePromotionRejected}
          onClose={() => setPromotionModalOpen(false)}
        />
      )}

      {/* Lifestyle and Marketplace Modal */}
      {lifestyleOpen && (
        <LifestyleModal
          playerLevel={playerGradeLevelNumber}
          gradeLabel={liveGradeLevel || 'Ignite'}
          walletBalance={liveWalletBalance ?? 0}
          ownedIds={ownedLifestyleIds}
          equipped={equippedLifestyle}
          onPurchase={handlePurchaseLifestyleItem}
          onOpenCollection={handleOpenCollection}
          onClose={() => setLifestyleOpen(false)}
        />
      )}

      {/* My Collection & Live Equip Modal */}
      {collectionOpen && (
        <MyCollectionModal
          ownedIds={ownedLifestyleIds}
          equipped={equippedLifestyle}
          highlightedItemId={collectionFocusId}
          onToggleEquip={handleToggleEquipLifestyle}
          onBackToMarketplace={() => {
            dismissOtherPopups('lifestyle');
            setLifestyleOpen(true);
          }}
          onClose={() => setCollectionOpen(false)}
        />
      )}

      {/* Wallet & Append-Only NGN Transaction Ledger Modal */}
      {walletLedgerOpen && (
        <WalletLedgerModal
          balance={liveWalletBalance ?? 0}
          assetValue={walletAssetValue}
          netWorth={walletNetWorth || (liveWalletBalance ?? 0)}
          transactions={walletTransactions}
          loading={walletLedgerLoading}
          onClose={() => setWalletLedgerOpen(false)}
        />
      )}
    </div>
  );
}
