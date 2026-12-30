'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { findOfficePath } from './officeNavigation';

/**
 * Computes an obstacle-free A* waypoint path passing near `anchorPos` so walking NPCs
 * (CEO Steve Babaeko, Creative Director, etc.) NEVER clip through desks, walls, planters,
 * sofas, snooker table, or other office elements.
 */
function buildObstacleFreeWalkbyPath(
  anchorPos: [number, number, number],
  halfSpan = 2.8
): THREE.Vector3[] {
  const ax = anchorPos[0];
  const ay = anchorPos[1];
  const az = anchorPos[2];

  // Try natural corridor offsets around the anchor to find the cleanest walkable start -> mid -> end route
  const aisleOffsetZ = az > 10 ? -1.35 : 1.35;
  const candidatePairs: Array<[THREE.Vector3, THREE.Vector3, THREE.Vector3]> = [
    [
      new THREE.Vector3(ax - halfSpan, ay, az + aisleOffsetZ),
      new THREE.Vector3(ax, ay, az + aisleOffsetZ),
      new THREE.Vector3(ax + halfSpan, ay, az + aisleOffsetZ)
    ],
    [
      new THREE.Vector3(ax - halfSpan, ay, az - aisleOffsetZ),
      new THREE.Vector3(ax, ay, az - aisleOffsetZ),
      new THREE.Vector3(ax + halfSpan, ay, az - aisleOffsetZ)
    ],
    [
      new THREE.Vector3(ax + 1.35, ay, az - halfSpan),
      new THREE.Vector3(ax + 1.35, ay, az),
      new THREE.Vector3(ax + 1.35, ay, az + halfSpan)
    ]
  ];

  for (const [startCandidate, midCandidate, endCandidate] of candidatePairs) {
    const leg1 = findOfficePath(startCandidate, midCandidate);
    const leg2 = findOfficePath(
      leg1.valid && leg1.path.length > 0 ? leg1.path[leg1.path.length - 1] : midCandidate,
      endCandidate
    );
    const combined: THREE.Vector3[] = [];
    if (leg1.valid && leg1.path.length > 0) {
      combined.push(...leg1.path);
    }
    if (leg2.valid && leg2.path.length > 0) {
      for (const pt of leg2.path) {
        if (combined.length === 0 || combined[combined.length - 1].distanceTo(pt) > 0.08) {
          combined.push(pt);
        }
      }
    }
    if (combined.length >= 2) {
      let totalDist = 0;
      for (let i = 1; i < combined.length; i++) {
        totalDist += combined[i - 1].distanceTo(combined[i]);
      }
      if (totalDist >= 1.8) {
        return combined;
      }
    }
  }

  // Fallback safe central corridor if anchor was in a tight corner
  const fallback = findOfficePath(
    new THREE.Vector3(-4.2, 0, -0.4),
    new THREE.Vector3(3.2, 0, -0.4)
  );
  return fallback.valid && fallback.path.length >= 2
    ? fallback.path
    : [new THREE.Vector3(-4.2, 0, -0.4), new THREE.Vector3(3.2, 0, -0.4)];
}

/**
 * Samples a position and smooth facing yaw along a waypoint polyline at normalized progress `t` in [0, 1].
 */
function samplePolyline(
  points: THREE.Vector3[],
  t: number
): { pos: THREE.Vector3; yaw: number } {
  if (points.length === 0) {
    return { pos: new THREE.Vector3(0, 0, 0), yaw: 0 };
  }
  if (points.length === 1) {
    return { pos: points[0].clone(), yaw: 0 };
  }

  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 1; i < points.length; i++) {
    const len = points[i - 1].distanceTo(points[i]);
    segLengths.push(len);
    totalLen += len;
  }
  if (totalLen < 0.001) {
    return { pos: points[0].clone(), yaw: 0 };
  }

  const targetDist = THREE.MathUtils.clamp(t, 0, 1) * totalLen;
  let accum = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (accum + segLen >= targetDist || i === segLengths.length - 1) {
      const localT = segLen > 0.0001 ? THREE.MathUtils.clamp((targetDist - accum) / segLen, 0, 1) : 0;
      const a = points[i];
      const b = points[i + 1];
      const pos = new THREE.Vector3().lerpVectors(a, b, localT);
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const yaw = Math.hypot(dx, dz) > 0.001 ? Math.atan2(dx, dz) : 0;
      return { pos, yaw };
    }
    accum += segLen;
  }
  return { pos: points[points.length - 1].clone(), yaw: 0 };
}

function createChowdeckBoxTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0C513F';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#FFC501';
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillRect(0, 234, 512, 22);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 68px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHOWDECK', 256, 124);

  ctx.fillStyle = '#A7F3D0';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText('FAST LAGOS DELIVERY', 256, 180);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Creative Director NPC carrying a pitch board who organically walks past the player's desk
 * during the randomized "Creative Director is walking past your desk" office moment.
 */
export function CreativeDirectorWalkbyNPC({
  active,
  deskPos
}: {
  active: boolean;
  deskPos: [number, number, number];
}) {
  const groupRef = useRef<THREE.Group>(null);
  const legLRef = useRef<THREE.Mesh>(null);
  const legRRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);
  const walkPath = useMemo(
    () => (active ? buildObstacleFreeWalkbyPath(deskPos, 2.8) : []),
    [active, deskPos]
  );

  useEffect(() => {
    if (active) {
      progressRef.current = 0;
    }
  }, [active]);

  useFrame((_, delta) => {
    if (!active || !groupRef.current || walkPath.length < 2) return;
    const dt = Math.min(delta, 0.05);
    progressRef.current = Math.min(1, progressRef.current + dt * 0.11);
    const p = progressRef.current;

    const { pos, yaw } = samplePolyline(walkPath, p);
    groupRef.current.position.copy(pos);
    let diff = yaw - groupRef.current.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    groupRef.current.rotation.y += diff * Math.min(1, dt * 10);

    const stride = Math.sin(p * Math.PI * 16) * 0.28;
    if (legLRef.current) legLRef.current.rotation.x = stride;
    if (legRRef.current) legRRef.current.rotation.x = -stride;
  });

  if (!active || walkPath.length === 0) return null;

  const initialPos = walkPath[0];

  return (
    <group ref={groupRef} position={[initialPos.x, initialPos.y, initialPos.z]}>
      {/* Legs */}
      <mesh ref={legLRef} position={[-0.085, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.062, 0.055, 0.84, 10]} />
        <meshStandardMaterial color="#0F172A" roughness={0.7} />
      </mesh>
      <mesh ref={legRRef} position={[0.085, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.062, 0.055, 0.84, 10]} />
        <meshStandardMaterial color="#0F172A" roughness={0.7} />
      </mesh>
      {/* Tailored Charcoal Creative Blazer */}
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.185, 0.155, 0.58, 12]} />
        <meshStandardMaterial color="#18181B" roughness={0.55} />
      </mesh>
      {/* Crimson Pocket Square Accent */}
      <mesh position={[0.08, 1.22, 0.165]}>
        <boxGeometry args={[0.05, 0.03, 0.015]} />
        <meshStandardMaterial color="#E11D48" roughness={0.4} />
      </mesh>
      {/* Arms */}
      <mesh position={[-0.22, 1.06, 0]} rotation={[0, 0, 0.12]} castShadow>
        <cylinderGeometry args={[0.048, 0.042, 0.48, 8]} />
        <meshStandardMaterial color="#18181B" roughness={0.55} />
      </mesh>
      <mesh position={[0.22, 1.06, 0.08]} rotation={[-0.35, 0, -0.15]} castShadow>
        <cylinderGeometry args={[0.048, 0.042, 0.48, 8]} />
        <meshStandardMaterial color="#18181B" roughness={0.55} />
      </mesh>
      {/* Pitch Board tucked under right arm */}
      <mesh position={[0.28, 1.02, 0.16]} rotation={[0.1, 0.15, 0]} castShadow>
        <boxGeometry args={[0.03, 0.42, 0.56]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
      </mesh>
      <mesh position={[0.298, 1.06, 0.16]} rotation={[0.1, 0.15, 0]}>
        <boxGeometry args={[0.005, 0.1, 0.44]} />
        <meshStandardMaterial color="#E11D48" roughness={0.4} />
      </mesh>
      {/* Head + Glasses */}
      <mesh position={[0, 1.52, 0]} castShadow>
        <sphereGeometry args={[0.135, 14, 14]} />
        <meshStandardMaterial color="#683D26" roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.57, -0.01]} castShadow>
        <sphereGeometry args={[0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#111114" roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.52, 0.13]}>
        <boxGeometry args={[0.16, 0.038, 0.02]} />
        <meshStandardMaterial color="#111827" roughness={0.25} metalness={0.6} />
      </mesh>

      <Html position={[0, 1.92, 0]} center zIndexRange={[25, 0]}>
        <div className="px-2.5 py-0.5 rounded-full bg-amber-500 text-[#11151E] text-[10px] font-display font-extrabold shadow-lg whitespace-nowrap">
          Creative Director
        </div>
      </Html>
    </group>
  );
}

/**
 * Meal plate (breakfast or lunch, plus optional Chowdeck branded bag) rendered on the player's desk.
 */
export function DeskMealPlate3D({
  deskPos,
  mealType
}: {
  deskPos: [number, number, number];
  mealType: 'breakfast' | 'lunch_home' | 'lunch_chowdeck' | null;
}) {
  if (!mealType) return null;

  const isBreakfast = mealType === 'breakfast';
  const isChowdeck = mealType === 'lunch_chowdeck';

  return (
    <group position={[deskPos[0] + 0.08, deskPos[1] + 0.77, deskPos[2] + 0.16]}>
      {/* Ceramic Plate */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.11, 0.018, 20]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.25} />
      </mesh>

      {/* Food Mound (Golden Breakfast vs Smokey Jollof Rice) */}
      <mesh position={[-0.02, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.085, 0.095, 0.026, 14]} />
        <meshStandardMaterial color={isBreakfast ? '#FBBF24' : '#DC582A'} roughness={0.75} />
      </mesh>
      {/* Grilled Protein / Eggs Garnish */}
      <mesh position={[0.055, 0.025, 0.02]} castShadow>
        <boxGeometry args={[0.065, 0.028, 0.05]} />
        <meshStandardMaterial color={isBreakfast ? '#FEF3C7' : '#7C2D12'} roughness={0.65} />
      </mesh>
      {/* Plantain Slices */}
      <mesh position={[0.01, 0.022, -0.055]} rotation={[0, 0.4, 0]}>
        <boxGeometry args={[0.05, 0.016, 0.032]} />
        <meshStandardMaterial color="#D97706" roughness={0.55} />
      </mesh>

      {/* Fork beside Plate */}
      <mesh position={[0.17, 0.008, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.004, 0.005, 0.15, 6]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.25} />
      </mesh>

      {/* Green Chowdeck Delivery Bag beside the plate */}
      {isChowdeck && (
        <group position={[-0.24, 0.09, -0.05]} rotation={[0, 0.25, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.14, 0.18, 0.1]} />
            <meshStandardMaterial color="#0C513F" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.02, 0.052]}>
            <boxGeometry args={[0.1, 0.03, 0.004]} />
            <meshStandardMaterial color="#FFC501" roughness={0.5} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Chowdeck-Branded Delivery Bike + Rider NPC waiting right outside the front gate
 * when the player's Chowdeck order arrives.
 */
export function ChowdeckDeliveryScene3D({ visible }: { visible: boolean }) {
  const boxTex = useMemo(() => createChowdeckBoxTexture(), []);
  useEffect(() => () => boxTex?.dispose(), [boxTex]);

  if (!visible) return null;

  return (
    <group position={[-18.5, 0, 4.9]} rotation={[0, Math.PI / 2 - 0.12, 0]}>
      {/* Delivery Bike */}
      <group position={[0, 0, 0]}>
        {/* Rear & Front Tires */}
        <mesh position={[0, 0.28, -0.56]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[0.24, 0.065, 10, 20]} />
          <meshStandardMaterial color="#111827" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.28, 0.56]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[0.24, 0.065, 10, 20]} />
          <meshStandardMaterial color="#111827" roughness={0.85} />
        </mesh>
        {/* Bike Frame & Green Chowdeck Body */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <boxGeometry args={[0.26, 0.28, 1.15]} />
          <meshStandardMaterial color="#0C513F" roughness={0.38} metalness={0.22} />
        </mesh>
        {/* Seat */}
        <mesh position={[0, 0.74, -0.04]} castShadow>
          <boxGeometry args={[0.24, 0.1, 0.52]} />
          <meshStandardMaterial color="#1F2937" roughness={0.8} />
        </mesh>
        {/* Front Fork & Handlebars */}
        <mesh position={[0, 0.78, 0.48]} rotation={[-0.25, 0, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.035, 0.56, 8]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.02, 0.42]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.54, 8]} />
          <meshStandardMaterial color="#0F172A" roughness={0.5} />
        </mesh>
        {/* Warm Headlight */}
        <mesh position={[0, 0.86, 0.58]}>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial color="#FEF9C3" emissive="#FDE047" emissiveIntensity={0.8} />
        </mesh>
        {/* Iconic Rear CHOWDECK Delivery Box */}
        <mesh position={[0, 1.04, -0.52]} castShadow>
          <boxGeometry args={[0.52, 0.48, 0.52]} />
          <meshStandardMaterial
            map={boxTex ?? undefined}
            color="#FFFFFF"
            roughness={0.35}
          />
        </mesh>
      </group>

      {/* Chowdeck Rider NPC Standing Next to Bike */}
      <group position={[0.72, 0, 0.12]} rotation={[0, 0.35, 0]}>
        <mesh position={[-0.08, 0.42, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.055, 0.84, 10]} />
          <meshStandardMaterial color="#1E293B" roughness={0.8} />
        </mesh>
        <mesh position={[0.08, 0.42, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.055, 0.84, 10]} />
          <meshStandardMaterial color="#1E293B" roughness={0.8} />
        </mesh>
        {/* Branded Green Chowdeck Jacket */}
        <mesh position={[0, 1.08, 0]} castShadow>
          <cylinderGeometry args={[0.175, 0.15, 0.54, 12]} />
          <meshStandardMaterial color="#0C513F" roughness={0.6} />
        </mesh>
        {/* Yellow Reflective Stripe */}
        <mesh position={[0, 1.08, 0.165]}>
          <boxGeometry args={[0.26, 0.05, 0.02]} />
          <meshStandardMaterial color="#FFC501" roughness={0.4} />
        </mesh>
        {/* Arms */}
        <mesh position={[-0.21, 1.05, 0]} rotation={[0, 0, 0.14]} castShadow>
          <cylinderGeometry args={[0.045, 0.04, 0.46, 8]} />
          <meshStandardMaterial color="#0C513F" roughness={0.6} />
        </mesh>
        <mesh position={[0.21, 1.05, 0.06]} rotation={[-0.25, 0, -0.14]} castShadow>
          <cylinderGeometry args={[0.045, 0.04, 0.46, 8]} />
          <meshStandardMaterial color="#0C513F" roughness={0.6} />
        </mesh>
        {/* Rider Head + Green Helmet */}
        <mesh position={[0, 1.49, 0]} castShadow>
          <sphereGeometry args={[0.13, 14, 14]} />
          <meshStandardMaterial color="#6F4028" roughness={0.58} />
        </mesh>
        <mesh position={[0, 1.54, -0.01]} castShadow>
          <sphereGeometry args={[0.148, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
          <meshStandardMaterial color="#0C513F" roughness={0.32} metalness={0.18} />
        </mesh>
        {/* Green Chowdeck Order Bag in Hand */}
        <mesh position={[0.24, 0.88, 0.16]} castShadow>
          <boxGeometry args={[0.14, 0.18, 0.1]} />
          <meshStandardMaterial color="#0C513F" roughness={0.75} />
        </mesh>

        <Html position={[0, 1.94, 0]} center zIndexRange={[25, 0]}>
          <div className="px-2.5 py-1 rounded-full bg-[#0C513F] text-[#FFC501] text-[10px] font-display font-bold shadow-lg whitespace-nowrap border border-[#FFC501]/40 animate-bounce">
            Chowdeck · Order Ready
          </div>
        </Html>
      </group>
    </group>
  );
}

/**
 * Steve Babaeko (CEO & Founder) walking past the player's current location anywhere in the office.
 */
export function SteveBabaekoWalkbyNPC({
  active,
  anchorPos
}: {
  active: boolean;
  anchorPos: [number, number, number];
}) {
  const groupRef = useRef<THREE.Group>(null);
  const legLRef = useRef<THREE.Mesh>(null);
  const legRRef = useRef<THREE.Mesh>(null);
  const progressRef = useRef(0);
  const walkPath = useMemo(
    () => (active ? buildObstacleFreeWalkbyPath(anchorPos, 3.0) : []),
    [active, anchorPos]
  );
  const totalPathLength = useMemo(() => {
    let total = 0;
    for (let i = 1; i < walkPath.length; i++) {
      total += walkPath[i].distanceTo(walkPath[i - 1]);
    }
    return Math.max(1, total);
  }, [walkPath]);

  useEffect(() => {
    if (active) {
      progressRef.current = 0;
    }
  }, [active]);

  useFrame((_, delta) => {
    if (!active || !groupRef.current || walkPath.length < 2) return;
    const dt = Math.min(delta, 0.05);
    // Natural, unhurried executive walking pace (~0.95 m/s) independent of path length
    const CEO_WALK_SPEED = 0.95;
    progressRef.current = Math.min(1, progressRef.current + (dt * CEO_WALK_SPEED) / totalPathLength);
    const p = progressRef.current;

    const { pos, yaw } = samplePolyline(walkPath, p);
    groupRef.current.position.copy(pos);
    let diff = yaw - groupRef.current.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    groupRef.current.rotation.y += diff * Math.min(1, dt * 6);

    const distanceWalked = p * totalPathLength;
    const stride = p < 1 ? Math.sin(distanceWalked * 3.1) * 0.22 : 0;
    if (legLRef.current) legLRef.current.rotation.x = stride;
    if (legRRef.current) legRRef.current.rotation.x = -stride;
  });

  if (!active || walkPath.length === 0) return null;

  const initialPos = walkPath[0];

  return (
    <group ref={groupRef} position={[initialPos.x, initialPos.y, initialPos.z]}>
      {/* Tailored Trousers */}
      <mesh ref={legLRef} position={[-0.085, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.064, 0.056, 0.84, 10]} />
        <meshStandardMaterial color="#0F172A" roughness={0.68} />
      </mesh>
      <mesh ref={legRRef} position={[0.085, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.064, 0.056, 0.84, 10]} />
        <meshStandardMaterial color="#0F172A" roughness={0.68} />
      </mesh>
      {/* Signature Founder Navy Blazer over Crisp White Tee */}
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.16, 0.58, 12]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.13, 0.165]}>
        <boxGeometry args={[0.12, 0.36, 0.025]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
      </mesh>
      {/* Arms */}
      <mesh position={[-0.225, 1.06, 0]} rotation={[0, 0, 0.12]} castShadow>
        <cylinderGeometry args={[0.05, 0.043, 0.48, 8]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      <mesh position={[0.225, 1.06, 0.04]} rotation={[-0.2, 0, -0.14]} castShadow>
        <cylinderGeometry args={[0.05, 0.043, 0.48, 8]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      {/* Head + Signature Glasses */}
      <mesh position={[0, 1.53, 0]} castShadow>
        <sphereGeometry args={[0.136, 14, 14]} />
        <meshStandardMaterial color="#6D412A" roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.58, -0.01]} castShadow>
        <sphereGeometry args={[0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshStandardMaterial color="#18181B" roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.53, 0.132]}>
        <boxGeometry args={[0.165, 0.04, 0.02]} />
        <meshStandardMaterial color="#D97706" roughness={0.25} metalness={0.7} />
      </mesh>

      <Html position={[0, 1.96, 0]} center zIndexRange={[25, 0]}>
        <div className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-rose-600 text-white text-[10px] font-display font-extrabold shadow-lg whitespace-nowrap border border-white/25">
          Steve Babaeko · CEO
        </div>
      </Html>
    </group>
  );
}
