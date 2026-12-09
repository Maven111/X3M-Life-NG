'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  Briefcase,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
  X
} from 'lucide-react';
import { Badge, BrandLogo } from '@/components/ui';
import { LogoutButton } from '@/components/auth/LogoutButton';
import { NotificationCenter } from '@/components/notifications/NotificationCenter';
import type { NotificationItemDTO } from '@/services/notification.service';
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
  WorkstationDesk
} from './OfficeFurniture';
import { OfficePlayerCharacter, type MoveCommand, type OfficeCharacterAppearance } from './OfficePlayerCharacter';
import { AgencyDailyEncounters } from './AgencyDailyEncounters';
import { findOfficePath } from './officeNavigation';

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
      controlsRef.current.update();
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
 * Subtle 3D destination ring + inner pulse for click/tap-to-move feedback.
 */
function DestinationMarker3D({
  marker,
  invalidRipple
}: {
  marker: { pos: THREE.Vector3; active: boolean } | null;
  invalidRipple: { pos: THREE.Vector3; expiresAt: number } | null;
}) {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerDotRef = useRef<THREE.Mesh>(null);
  const invalidRingRef = useRef<THREE.Mesh>(null);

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
    if (invalidRingRef.current && invalidRipple) {
      const remaining = Math.max(0, (invalidRipple.expiresAt - performance.now()) / 850);
      const s = 1 + (1 - remaining) * 0.65;
      invalidRingRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group>
      {marker?.active && (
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
      )}
      {invalidRipple && (
        <group position={[invalidRipple.pos.x, invalidRipple.pos.y + 0.04, invalidRipple.pos.z]}>
          <mesh ref={invalidRingRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.2, 0.29, 24]} />
            <meshBasicMaterial color="#EF4444" transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}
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
function ExteriorEnvironment({ onFloorPointerUp }: { onFloorPointerUp?: (e: ThreeEvent<PointerEvent>) => void }) {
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
      <mesh position={[-15.45, -0.015, 0]} receiveShadow onPointerUp={onFloorPointerUp}>
        <boxGeometry args={[6.7, 0.04, 18.6]} />
        <meshStandardMaterial color="#CFC4B0" roughness={0.86} />
      </mesh>

      {/* Subtle Courtyard Paver Band leading from Gate straight to Glass Doors */}
      <mesh position={[-15.45, 0.008, 5.4]} receiveShadow onPointerUp={onFloorPointerUp}>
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
        <mesh position={[0, 0.035, 0]} receiveShadow onPointerUp={onFloorPointerUp}>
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
function ReceptionArea({ doorOpenRef }: { doorOpenRef: React.MutableRefObject<number> }) {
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

        {/* Welcome mat inside entrance */}
        <mesh position={[0, 0.014, 0.85]} receiveShadow>
          <boxGeometry args={[2.1, 0.02, 1.05]} />
          <meshStandardMaterial color="#252A34" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.017, 0.85]}>
          <boxGeometry args={[1.9, 0.02, 0.08]} />
          <meshStandardMaterial color="#E11D48" roughness={0.85} />
        </mesh>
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
          <meshStandardMaterial color="#171A21" roughness={0.6} />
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
        <group position={[0, 0, 0.85]} rotation={[0, Math.PI, 0]}>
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

        <group position={[-1.8, 0, -0.2]} rotation={[0, Math.PI / 2.2, 0]}>
          <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.16, 0.68]} />
            <meshStandardMaterial color="#1F2937" roughness={0.84} />
          </mesh>
          <mesh position={[0, 0.64, -0.27]} castShadow receiveShadow>
            <boxGeometry args={[0.72, 0.46, 0.14]} />
            <meshStandardMaterial color="#1F2937" roughness={0.84} />
          </mesh>
        </group>
      </group>

      <PottedPlant position={[-10.4, 0, 2.2]} scale={1.15} variant="fig" />
      <PottedPlant position={[-3.3, 0, 1.3]} scale={1.0} variant="monstera" />
      <PottedPlant position={[-9.9, 0, 7.6]} scale={0.95} variant="snake" />
      <PendantLight position={[-6.8, 3.2, 3.15]} length={3.2} accentHex="#F59E0B" />
    </group>
  );
}

/**
 * Connected Business Units (BU1, BU2, BU3) + Central Coffee & Brainstorm Hub.
 * Clean BU1/BU2/BU3 signposts (no subtitles), Road to Cannes award poster, & WE SPEAK AFRICA ethos wall.
 */
function BusinessUnitsAndHub({ onFloorPointerUp }: { onFloorPointerUp?: (e: ThreeEvent<PointerEvent>) => void }) {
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
        <WorkstationDesk position={[0.5, 0, -1.05]} rotation={[0, 0, 0]} accentHex="#0EA5E9" screenTitle="BU3 · MOTION" screenVariant="moodboard" chairColor="#1E2B36" />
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
        <mesh position={[0, 0.485, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onPointerUp={onFloorPointerUp}>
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

      {/* CENTRAL CREATIVE HUB / COFFEE & BRAINSTORM ISLAND */}
      <group position={[-0.6, 0, -4.4]}>
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 1.0, 2.8]} />
          <meshStandardMaterial color="#5E402A" roughness={0.62} />
        </mesh>
        <mesh position={[0, 1.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.76, 0.07, 2.96]} />
          <meshStandardMaterial color="#F5F2EC" roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.24, -0.85]}>
          <boxGeometry args={[0.42, 0.36, 0.36]} />
          <meshStandardMaterial color="#1F242D" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh position={[0, 1.28, -0.66]}>
          <boxGeometry args={[0.32, 0.14, 0.03]} />
          <meshStandardMaterial color="#E11D48" metalness={0.5} roughness={0.35} />
        </mesh>
        {[-0.85, 0, 0.85].map((sz, i) => (
          <group key={i} position={[1.1, 0, sz]}>
            <mesh position={[0, 0.7, 0]} castShadow>
              <cylinderGeometry args={[0.19, 0.17, 0.07, 14]} />
              <meshStandardMaterial color="#C86336" roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.68, 8]} />
              <meshStandardMaterial color="#1B1F27" metalness={0.75} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.02, 0]}>
              <cylinderGeometry args={[0.18, 0.18, 0.03, 12]} />
              <meshStandardMaterial color="#1B1F27" metalness={0.75} roughness={0.35} />
            </mesh>
          </group>
        ))}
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
function OfficeArchitecture({ onFloorPointerUp }: { onFloorPointerUp?: (e: ThreeEvent<PointerEvent>) => void }) {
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
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onPointerUp={onFloorPointerUp}>
        <planeGeometry args={[24, 18]} />
        <meshStandardMaterial map={oakTex ?? undefined} roughness={0.62} metalness={0.04} />
      </mesh>

      {/* Honed Terrazzo Reception & Circulation Runner */}
      <mesh position={[-6.8, 0.012, 4.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onPointerUp={onFloorPointerUp}>
        <planeGeometry args={[10.2, 8.6]} />
        <meshStandardMaterial map={terrazzoTex ?? undefined} roughness={0.42} metalness={0.06} />
      </mesh>
      <mesh position={[-0.6, 0.012, 0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow onPointerUp={onFloorPointerUp}>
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
  const [encountersReady, setEncountersReady] = useState(!initialArrive);
  const [encounterTrigger, setEncounterTrigger] = useState(0);
  const [liveClockLabel, setLiveClockLabel] = useState<string>(`Day ${hiredGameDay} · 09:00 AM`);
  const [liveWalletBalance, setLiveWalletBalance] = useState<number | undefined>(walletBalance);
  const [moveCommand, setMoveCommand] = useState<MoveCommand | null>(null);
  const [destMarker, setDestMarker] = useState<{ pos: THREE.Vector3; active: boolean } | null>(null);
  const [invalidRipple, setInvalidRipple] = useState<{ pos: THREE.Vector3; expiresAt: number } | null>(null);
  const [navToast, setNavToast] = useState<string | null>(null);
  const [followPlayer, setFollowPlayer] = useState(false);

  const controlsRef = useRef<any>(null);
  const doorOpenRef = useRef(0);
  const enteredBuildingRef = useRef(false);
  const shouldWalkInRef = useRef(initialArrive);
  const mobileAreaMenuRef = useRef<HTMLDivElement>(null);
  const playerPosRef = useRef(new THREE.Vector3(3.0, 0, -4.6));
  const pointerDownRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const moveSeqRef = useRef(0);
  const invalidTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (invalidTimerRef.current) clearTimeout(invalidTimerRef.current);
    };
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
    setMounted(true);
  }, []);

  // Sync authoritative server clock + wallet gently on mount when connected player record exists
  useEffect(() => {
    if (!hasEmployeeRecord) return;
    let active = true;
    fetch('/api/clock/sync')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.clock) return;
        setLiveClockLabel(`${data.clock.formattedDate} · ${data.clock.formattedTime}`);
      })
      .catch(() => {});

    fetch('/api/wallet')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || typeof data?.wallet?.balance !== 'number') return;
        setLiveWalletBalance(data.wallet.balance);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [hasEmployeeRecord]);

  // Choreography during arrival walk-in: Compound Gate -> Reception -> Overview / BU
  const handleWalkProgress = useCallback((pos: THREE.Vector3, doorOpen: number, isWalking: boolean) => {
    doorOpenRef.current = doorOpen;
    if (isWalking && shouldWalkInRef.current && !enteredBuildingRef.current && pos.x > -10.8) {
      enteredBuildingRef.current = true;
      setPreset('overview');
    }
  }, []);

  const handleArriveAtBU = useCallback(() => {
    shouldWalkInRef.current = false;
    setShouldWalkIn(false);
    setEncountersReady(true);
    setEncounterTrigger((n) => n + 1);
  }, []);

  const selectPreset = useCallback((next: CameraPresetKey) => {
    setFollowPlayer(false);
    setPreset(next);
    setCameraMoveNonce((n) => n + 1);
    setMobileAreaMenuOpen(false);
  }, []);

  const handleFloorPointerUp = useCallback((e: ThreeEvent<PointerEvent>) => {
    // Ignore drag/orbit gestures
    const down = pointerDownRef.current;
    if (down) {
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const elapsed = performance.now() - down.time;
      if (moved > 8 || elapsed > 450) return;
    }

    // Only accept clicks/taps where the walkable floor is the closest hit (not occluded by furniture/walls/player)
    if (e.intersections[0]?.object !== e.object) return;

    e.stopPropagation();
    const res = findOfficePath(playerPosRef.current, e.point);
    if (!res.valid) {
      const ripplePos = e.point.clone();
      setInvalidRipple({ pos: ripplePos, expiresAt: performance.now() + 850 });
      setNavToast("Can't walk there — area blocked");
      if (invalidTimerRef.current) clearTimeout(invalidTimerRef.current);
      invalidTimerRef.current = setTimeout(() => {
        setInvalidRipple(null);
        setNavToast(null);
      }, 1300);
      return;
    }

    setInvalidRipple(null);
    setNavToast(null);
    moveSeqRef.current += 1;
    setMoveCommand({
      id: moveSeqRef.current,
      path: res.path,
      destination: res.destination
    });
    setDestMarker({ pos: res.destination, active: true });
    setFollowPlayer(true);
  }, []);

  const handleDestinationReached = useCallback(() => {
    setDestMarker((prev) => (prev ? { ...prev, active: false } : null));
  }, []);

  const handleFollowInterrupt = useCallback(() => {
    setFollowPlayer(false);
  }, []);

  return (
    <div
      className="fixed inset-0 w-full h-full overflow-hidden bg-[#141820] select-none"
      onPointerDown={(e) => {
        pointerDownRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
      }}
    >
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

          <ExteriorEnvironment onFloorPointerUp={handleFloorPointerUp} />
          <OfficeArchitecture onFloorPointerUp={handleFloorPointerUp} />
          <ReceptionArea doorOpenRef={doorOpenRef} />
          <BusinessUnitsAndHub onFloorPointerUp={handleFloorPointerUp} />
          <DestinationMarker3D marker={destMarker} invalidRipple={invalidRipple} />

          <OfficePlayerCharacter
            unitCode={unitCode}
            shouldWalkIn={shouldWalkIn}
            walkKey={walkKey}
            moveCommand={moveCommand}
            appearance={appearance}
            playerPosRef={playerPosRef}
            onWalkProgress={handleWalkProgress}
            onArrive={handleArriveAtBU}
            onDestinationReached={handleDestinationReached}
          />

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

      {navToast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full bg-[#181C24]/95 border border-rose-500/45 text-xs font-display font-semibold text-rose-200 shadow-elevation-3 animate-in fade-in duration-150"
        >
          {navToast}
        </div>
      )}

      {/* =====================================================================
          INTEGRATED AGENCY HUD + DASHBOARD ELEMENTS (RESPONSIVE TOP BAR)
          ===================================================================== */}
      <header className="pointer-events-none fixed top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 z-20 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: Player Identity + Grade + Employment Status */}
          <div className="pointer-events-auto flex items-center gap-2 sm:gap-3 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-2xl bg-[#11151E]/88 backdrop-blur-xl border border-white/15 shadow-elevation-3 min-w-0">
            <div className="shrink-0 hidden xs:block sm:block">
              <BrandLogo size="sm" variant="light" />
            </div>
            <div className="h-6 sm:h-7 w-px bg-white/15 hidden sm:block" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="text-xs sm:text-sm font-display font-bold text-white truncate max-w-[110px] sm:max-w-none">
                  {playerName || 'X3M Associate'}
                </span>
                {gradeLevel && (
                  <Badge variant="primary" size="sm">
                    {gradeLevel}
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
                {typeof performanceScore === 'number' ? ` · Score ${Math.round(performanceScore)}%` : ''}
              </div>
            </div>
          </div>

          {/* Center (Desktop): Live Clock, Salary & Wallet Pill */}
          <div className="pointer-events-auto hidden md:flex items-center gap-3 px-4 py-2 rounded-2xl bg-[#11151E]/88 backdrop-blur-xl border border-white/15 shadow-elevation-3 text-xs font-body text-white">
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
                <div>
                  <span className="text-white/55 mr-1">Wallet:</span>
                  <span className="font-display font-bold text-emerald-400">
                    ₦{liveWalletBalance.toLocaleString()}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Right: Career/History Drawer Toggle, Email Inbox (Offer Letter), Sign Out */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setCareerDrawerOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full bg-[#11151E]/88 hover:bg-[#1E2433] backdrop-blur-xl border border-white/15 text-xs font-display font-bold text-white transition-colors shadow-elevation-2 cursor-pointer"
              aria-label="Agency Hub"
            >
              <History className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Agency Hub</span>
              <span className="sm:hidden">Hub</span>
            </button>

            <NotificationCenter initialNotifications={initialNotifications} />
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
              <span className="font-display font-bold text-emerald-400">
                ₦{liveWalletBalance.toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* =====================================================================
          INTEGRATED DASHBOARD PANEL (SLIDE-OVER: CAREER, SALARY, STATUS, HISTORY)
          ===================================================================== */}
      {careerDrawerOpen && (
        <aside
          aria-label="Agency Career Dashboard"
          className="fixed top-24 sm:top-20 left-3 right-3 sm:left-auto sm:right-4 z-30 w-auto sm:w-[calc(100vw-2rem)] sm:max-w-md max-h-[calc(100vh-8.5rem)] sm:max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl bg-surface text-foreground border border-outline-variant/60 shadow-elevation-5 p-4 sm:p-5 space-y-4 animate-in fade-in slide-in-from-right-4 duration-200"
        >
          <div className="flex items-center justify-between pb-3 border-b border-outline-variant/50">
            <div>
              <h2 className="text-base font-display font-extrabold text-foreground">
                {playerName || 'Employee Record'}
              </h2>
              <p className="text-xs text-surface-foreground/70 font-body">
                {[jobTitle || 'X3M Ideas HQ', unitName ? `${unitName} (${unitCode})` : unitCode]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCareerDrawerOpen(false)}
              aria-label="Close Agency Hub"
              className="w-8 h-8 rounded-full bg-surface-container hover:bg-surface-container-high flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Career Summary Grid (No Salary Band shown) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-surface-foreground/60 font-heading">
                <Briefcase className="w-3.5 h-3.5 text-primary" />
                <span>Career Track</span>
              </div>
              <div className="text-sm font-bold font-heading text-foreground mt-1">
                {trackName || 'Agency Track'}
              </div>
              {gradeLevel && (
                <div className="mt-1.5">
                  <Badge variant="primary" size="sm">{gradeLevel}</Badge>
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-surface-foreground/60 font-heading">
                <TrendingUp className="w-3.5 h-3.5 text-success" />
                <span>Starting Game Salary</span>
              </div>
              <div className="text-sm font-bold font-heading text-foreground mt-1">
                ₦{(salary ?? 150000).toLocaleString()}/mo
              </div>
              {typeof liveWalletBalance === 'number' && (
                <div className="text-[11px] text-surface-foreground/65 mt-1 font-body">
                  Wallet: ₦{liveWalletBalance.toLocaleString()}
                </div>
              )}
            </div>
          </div>

          {/* Employment Status */}
          <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-success" />
              <span className="text-xs font-semibold uppercase tracking-wider text-surface-foreground/70 font-heading">
                Employment Status
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="success" size="sm">{employmentStatus || 'ACTIVE'}</Badge>
              {typeof performanceScore === 'number' && (
                <Badge variant="default" size="sm">Score: {Math.round(performanceScore)}%</Badge>
              )}
            </div>
          </div>

          {/* Career History */}
          <div>
            <h3 className="text-xs font-display font-bold uppercase tracking-wider text-surface-foreground/70 mb-2">
              Career History
            </h3>
            {careerHistories.length === 0 ? (
              <p className="text-xs text-surface-foreground/60 font-body">No career history yet.</p>
            ) : (
              <div className="space-y-2">
                {careerHistories.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 rounded-xl bg-surface-container/60 border border-outline-variant/40 flex items-start justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="info" size="sm">{entry.eventType}</Badge>
                        <span className="text-xs font-semibold font-heading text-foreground">
                          {entry.roleTitleSnapshot}
                        </span>
                      </div>
                      {entry.notes && (
                        <p className="text-[11px] text-surface-foreground/70 mt-1 font-body">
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
                ))}
              </div>
            )}
          </div>
        </aside>
      )}

      {/* =====================================================================
          9-5 INTERACTIVE AGENCY POPUPS (COFFEE, BREAKFAST, CD PASSING, ETC.)
          ===================================================================== */}
      <AgencyDailyEncounters ready={encountersReady} triggerSignal={encounterTrigger} />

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
              className={`px-3 py-1.5 rounded-full text-xs font-display font-bold whitespace-nowrap transition-all cursor-pointer ${
                active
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
                className={`w-full px-3 py-2 rounded-xl text-xs font-display font-bold text-left flex items-center justify-between transition-all cursor-pointer ${
                  preset === 'overview'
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
                      className={`px-2.5 py-2 rounded-xl text-xs font-display font-bold text-left truncate transition-all cursor-pointer ${
                        active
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
    </div>
  );
}
