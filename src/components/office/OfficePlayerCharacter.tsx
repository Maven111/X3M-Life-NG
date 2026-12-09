'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DRACOLoader, GLTFLoader } from 'three-stdlib';
import {
  getOutfitColorSwatch,
  getSkinToneHex,
  type OutfitColorValue,
  type SkinToneValue
} from '@/config/character-options';
import { getSurfaceHeightAt } from './officeNavigation';

const CDN_3D_BASE = (process.env.NEXT_PUBLIC_3D_ASSETS_BASE_URL || '').replace(/\/+$/, '');
const LOCAL_GLB_URL = '/models/player-character.glb';
const PRIMARY_GLB_URL = CDN_3D_BASE ? `${CDN_3D_BASE}/players/player-character.glb` : LOCAL_GLB_URL;

export type CharacterAnimState = 'Idle' | 'Walking' | 'Sitting Idle' | 'Typing';

export interface OfficeCharacterAppearance {
  skinTone?: string;
  outfitColor?: string;
  hairstyle?: string;
}

export interface MoveCommand {
  id: number;
  path: THREE.Vector3[];
  destination: THREE.Vector3;
}

function fixGlbTextureFlip(tex: THREE.Texture | null | undefined): void {
  if (!tex || tex.userData.__x3mFlipFixed) return;
  if (!tex.flipY) {
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.y = -Math.abs(tex.repeat.y || 1);
    tex.offset.y = 1;
    tex.needsUpdate = true;
  }
  tex.userData.__x3mFlipFixed = true;
}

function loadGlb(loader: GLTFLoader, url: string): Promise<{ scene: THREE.Group; clips: THREE.AnimationClip[] }> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (gltf) => resolve({ scene: gltf.scene, clips: gltf.animations ?? [] }),
      undefined,
      (err) => reject(err)
    );
  });
}

let cachedOfficeGlbPromise: Promise<{ scene: THREE.Group; clips: THREE.AnimationClip[] }> | null = null;

function loadOfficeGlbOnce(): Promise<{ scene: THREE.Group; clips: THREE.AnimationClip[] }> {
  if (!cachedOfficeGlbPromise) {
    cachedOfficeGlbPromise = (async () => {
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath('/draco/');
      const loader = new GLTFLoader();
      loader.setDRACOLoader(dracoLoader);
      try {
        return await loadGlb(loader, PRIMARY_GLB_URL).catch(() =>
          PRIMARY_GLB_URL !== LOCAL_GLB_URL
            ? loadGlb(loader, LOCAL_GLB_URL)
            : Promise.reject(new Error('GLB load failed'))
        );
      } finally {
        dracoLoader.dispose();
      }
    })().catch((err) => {
      cachedOfficeGlbPromise = null;
      throw err;
    });
  }
  return cachedOfficeGlbPromise;
}

function getArrivalWaypoints(unitCode?: string): THREE.Vector3[] {
  const unit = (unitCode || 'BU2').toUpperCase();
  const basePath = [
    new THREE.Vector3(-17.8, 0, 5.4),
    new THREE.Vector3(-14.2, 0, 5.4),
    new THREE.Vector3(-11.4, 0, 5.4),
    new THREE.Vector3(-8.4, 0, 4.9),
    new THREE.Vector3(-0.9, 0, 4.4)
  ];

  if (unit === 'BU1') {
    basePath.push(
      new THREE.Vector3(-0.9, 0, -2.6),
      new THREE.Vector3(-4.4, 0, -2.9),
      new THREE.Vector3(-6.2, 0, -3.1)
    );
  } else if (unit === 'BU3') {
    basePath.push(
      new THREE.Vector3(2.4, 0, 3.6),
      new THREE.Vector3(3.8, 0, 3.6)
    );
  } else if (unit === 'BU4') {
    basePath.push(
      new THREE.Vector3(5.8, 0, 8.8),
      new THREE.Vector3(6.2, 0, 11.4),
      new THREE.Vector3(6.2, 0.48, 12.6),
      new THREE.Vector3(6.2, 0.48, 15.6)
    );
  } else {
    basePath.push(
      new THREE.Vector3(-0.9, 0, -4.6),
      new THREE.Vector3(3.0, 0, -4.6)
    );
  }
  return basePath;
}

function getStandingRestingPose(unitCode?: string): { pos: [number, number, number]; rotY: number } {
  const unit = (unitCode || 'BU2').toUpperCase();
  if (unit === 'BU1') return { pos: [-6.2, 0, -3.1], rotY: Math.PI };
  if (unit === 'BU3') return { pos: [3.8, 0, 3.6], rotY: Math.PI / 2 };
  if (unit === 'BU4') return { pos: [6.2, 0.48, 15.6], rotY: 0 };
  return { pos: [3.0, 0, -4.6], rotY: Math.PI / 2 };
}

/**
 * Integrates `player-character.glb` into the 3D X3M Ideas HQ office with:
 * - Pre-evaluated animation mixer (zero T-pose flash)
 * - 4-state animation blending machine (`Idle`, `Walking`, `Sitting Idle`, `Typing`)
 * - Smooth acceleration/deceleration, shortest-arc turning, and ground elevation tracking
 * - Support for both initial arrival walk-in and live click-to-move A* paths
 */
export function OfficePlayerCharacter({
  unitCode = 'BU2',
  shouldWalkIn = false,
  walkKey = 0,
  moveCommand = null,
  posture = 'standing',
  appearance,
  playerPosRef,
  onWalkProgress,
  onArrive,
  onDestinationReached
}: {
  unitCode?: string;
  shouldWalkIn?: boolean;
  walkKey?: number;
  moveCommand?: MoveCommand | null;
  posture?: 'standing' | 'sitting' | 'typing';
  appearance?: OfficeCharacterAppearance;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onWalkProgress?: (pos: THREE.Vector3, doorOpenAmount: number, isWalking: boolean) => void;
  onArrive?: () => void;
  onDestinationReached?: () => void;
}) {
  const [rig, setRig] = useState<{ scene: THREE.Group; clips: THREE.AnimationClip[] } | null>(null);
  const rootGroupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);

  const actionsRef = useRef<Record<CharacterAnimState, THREE.AnimationAction | null>>({
    Idle: null,
    Walking: null,
    'Sitting Idle': null,
    Typing: null
  });
  const activeAnimRef = useRef<CharacterAnimState>('Idle');
  const initializedPlacementRef = useRef(false);
  const lastMoveIdRef = useRef<number>(0);

  const arrivalWaypoints = useMemo(() => getArrivalWaypoints(unitCode), [unitCode]);
  const restingPose = useMemo(() => getStandingRestingPose(unitCode), [unitCode]);

  const locoRef = useRef<{
    mode: 'idle' | 'arrival' | 'clickMove';
    waypoints: THREE.Vector3[];
    wpIndex: number;
    speed: number;
    targetRotY: number | null;
    arrivedNotified: boolean;
  }>({
    mode: shouldWalkIn ? 'arrival' : 'idle',
    waypoints: shouldWalkIn ? arrivalWaypoints : [],
    wpIndex: 1,
    speed: 0,
    targetRotY: null,
    arrivedNotified: !shouldWalkIn
  });

  const tmpDir = useRef(new THREE.Vector3());

  const transitionToAnim = (next: CharacterAnimState, fadeSeconds = 0.24) => {
    if (activeAnimRef.current === next) return;
    const nextAction = actionsRef.current[next] ?? actionsRef.current.Idle;
    const prevAction = actionsRef.current[activeAnimRef.current];
    if (!nextAction) return;

    if (prevAction && prevAction !== nextAction) {
      nextAction.reset();
      nextAction.enabled = true;
      nextAction.setEffectiveWeight(1);
      nextAction.play();
      prevAction.crossFadeTo(nextAction, fadeSeconds, true);
    } else {
      Object.values(actionsRef.current).forEach((a) => {
        if (a && a !== nextAction) a.stop();
      });
      nextAction.reset().fadeIn(fadeSeconds).play();
    }
    activeAnimRef.current = next;
  };

  // Load GLB once and bind all 4 animation clips safely
  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const loaded = await loadOfficeGlbOnce();
        if (!active) return;

        const skinHex = getSkinToneHex((appearance?.skinTone as SkinToneValue) || 'rich_brown');
        const { hex: outfitHex } = getOutfitColorSwatch((appearance?.outfitColor as OutfitColorValue) || 'x3m_crimson');
        const skinColor = new THREE.Color(skinHex);
        const topColor = new THREE.Color(outfitHex);

        loaded.scene.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          const n = (mesh.name || '').toLowerCase();

          if (n.includes('body')) {
            const orig = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
            fixGlbTextureFlip(orig?.map);
            fixGlbTextureFlip(orig?.normalMap);
            mesh.material = new THREE.MeshStandardMaterial({
              color: skinColor.clone().multiplyScalar(1.35),
              map: orig?.map ?? null,
              normalMap: orig?.normalMap ?? null,
              roughness: 0.58,
              metalness: 0.04
            });
          } else if (n.includes('eyelash')) {
            mesh.castShadow = false;
            mesh.receiveShadow = false;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => {
              const std = m as THREE.MeshStandardMaterial;
              fixGlbTextureFlip(std.map);
              std.transparent = true;
              std.depthWrite = false;
              std.alphaTest = 0.2;
              std.needsUpdate = true;
            });
          } else if (n.includes('coat') || n.includes('shirt')) {
            mesh.material = new THREE.MeshStandardMaterial({
              color: topColor,
              roughness: 0.68,
              metalness: 0.05
            });
          } else if (n.includes('pant')) {
            mesh.material = new THREE.MeshStandardMaterial({
              color: '#1F2937',
              roughness: 0.78,
              metalness: 0.04
            });
          } else if (n.includes('shoe')) {
            mesh.material = new THREE.MeshStandardMaterial({
              color: '#F8FAFC',
              roughness: 0.45,
              metalness: 0.08
            });
          } else if (n.includes('hair')) {
            mesh.visible = false;
          }
        });

        const mixer = new THREE.AnimationMixer(loaded.scene);
        mixerRef.current = mixer;

        const findClip = (name: string) =>
          loaded.clips.find((c) => c.name.toLowerCase() === name.toLowerCase()) ?? null;

        const idleClip = findClip('Idle') ?? loaded.clips[0] ?? null;
        const walkClip = findClip('Walking');
        const sitIdleClip = findClip('Sitting Idle');
        const typingClip = findClip('Typing');

        actionsRef.current = {
          Idle: idleClip ? mixer.clipAction(idleClip) : null,
          Walking: walkClip ? mixer.clipAction(walkClip) : null,
          'Sitting Idle': sitIdleClip ? mixer.clipAction(sitIdleClip) : null,
          Typing: typingClip ? mixer.clipAction(typingClip) : null
        };

        // Pre-step mixer before first frame so T-pose NEVER flashes
        const initialState: CharacterAnimState = shouldWalkIn && actionsRef.current.Walking ? 'Walking' : 'Idle';
        const initialAction = actionsRef.current[initialState];
        if (initialAction) {
          initialAction.reset().play();
          mixer.update(0.08);
          activeAnimRef.current = initialState;
        }
        loaded.scene.updateMatrixWorld(true);

        setRig(loaded);
      } catch (err) {
        console.error('[OfficePlayerCharacter] Unable to load player-character.glb:', err);
      }
    })();

    return () => {
      active = false;
      if (mixerRef.current) {
        mixerRef.current.stopAllAction();
        mixerRef.current = null;
      }
    };
  }, [appearance?.skinTone, appearance?.outfitColor]);

  // Initialize character position on rig ready or explicit walk-in replay
  useEffect(() => {
    if (!rig || !mixerRef.current) return;
    const group = rootGroupRef.current;
    if (!group) return;

    if (shouldWalkIn) {
      locoRef.current = {
        mode: 'arrival',
        waypoints: arrivalWaypoints,
        wpIndex: 1,
        speed: 0.8,
        targetRotY: restingPose.rotY,
        arrivedNotified: false
      };
      group.position.copy(arrivalWaypoints[0]);
      group.rotation.set(0, Math.PI / 2, 0);
      group.updateMatrixWorld(true);
      playerPosRef?.current.copy(group.position);
      transitionToAnim('Walking', 0.18);
      initializedPlacementRef.current = true;
    } else if (!initializedPlacementRef.current) {
      locoRef.current = {
        mode: 'idle',
        waypoints: [],
        wpIndex: 0,
        speed: 0,
        targetRotY: null,
        arrivedNotified: true
      };
      group.position.set(...restingPose.pos);
      group.rotation.set(0, restingPose.rotY, 0);
      group.updateMatrixWorld(true);
      playerPosRef?.current.copy(group.position);
      transitionToAnim('Idle', 0.2);
      initializedPlacementRef.current = true;
    }
  }, [rig, shouldWalkIn, walkKey, arrivalWaypoints, restingPose, playerPosRef]);

  // Apply live click-to-move destination updates seamlessly mid-stride
  useEffect(() => {
    if (!rig || !moveCommand || moveCommand.id === lastMoveIdRef.current) return;
    lastMoveIdRef.current = moveCommand.id;

    if (moveCommand.path.length === 0) return;

    locoRef.current = {
      mode: 'clickMove',
      waypoints: moveCommand.path,
      wpIndex: 0,
      speed: Math.max(locoRef.current.speed, 0.5),
      targetRotY: null,
      arrivedNotified: false
    };
    transitionToAnim('Walking', 0.2);
  }, [rig, moveCommand]);

  // Synchronize seated/typing posture when stationary
  useEffect(() => {
    if (!rig || locoRef.current.mode !== 'idle') return;
    if (posture === 'typing' && actionsRef.current.Typing) {
      transitionToAnim('Typing', 0.28);
    } else if (posture === 'sitting' && actionsRef.current['Sitting Idle']) {
      transitionToAnim('Sitting Idle', 0.28);
    } else {
      transitionToAnim('Idle', 0.28);
    }
  }, [rig, posture]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const mixer = mixerRef.current;
    const group = rootGroupRef.current;
    if (!group) return;

    const loco = locoRef.current;
    const isMoving = loco.mode !== 'idle' && loco.wpIndex < loco.waypoints.length;

    if (isMoving) {
      const target = loco.waypoints[loco.wpIndex];
      const isFinalSegment = loco.wpIndex === loco.waypoints.length - 1;

      const dir = tmpDir.current.subVectors(target, group.position);
      const horizDist = Math.hypot(dir.x, dir.z);

      // Compute remaining path distance for smooth deceleration into final stop
      let remainingTotal = horizDist;
      if (!isFinalSegment) {
        for (let i = loco.wpIndex; i < loco.waypoints.length - 1; i++) {
          remainingTotal += loco.waypoints[i].distanceTo(loco.waypoints[i + 1]);
        }
      }

      const maxSpeed = 2.75;
      const accel = 9.0;
      const decelZone = 0.85;
      const targetSpeed =
        remainingTotal < decelZone
          ? Math.max(0.65, maxSpeed * (remainingTotal / decelZone))
          : maxSpeed;

      if (loco.speed < targetSpeed) {
        loco.speed = Math.min(targetSpeed, loco.speed + accel * dt);
      } else {
        loco.speed = Math.max(targetSpeed, loco.speed - accel * 1.2 * dt);
      }

      const stepDist = loco.speed * dt;
      if (horizDist <= Math.max(0.06, stepDist)) {
        group.position.x = target.x;
        group.position.z = target.z;
        group.position.y = getSurfaceHeightAt(target.x, target.z);
        loco.wpIndex += 1;

        if (loco.wpIndex >= loco.waypoints.length) {
          const prevMode = loco.mode;
          loco.mode = 'idle';
          loco.speed = 0;

          if (loco.targetRotY !== null) {
            group.rotation.y = loco.targetRotY;
          }

          const restAnim: CharacterAnimState =
            posture === 'typing' && actionsRef.current.Typing
              ? 'Typing'
              : posture === 'sitting' && actionsRef.current['Sitting Idle']
                ? 'Sitting Idle'
                : 'Idle';
          transitionToAnim(restAnim, 0.28);

          if (!loco.arrivedNotified) {
            loco.arrivedNotified = true;
            if (prevMode === 'arrival') {
              onArrive?.();
            } else {
              onDestinationReached?.();
            }
          }
        }
      } else {
        const nx = dir.x / horizDist;
        const nz = dir.z / horizDist;
        group.position.x += nx * stepDist;
        group.position.z += nz * stepDist;
        group.position.y = getSurfaceHeightAt(group.position.x, group.position.z);

        // Smooth shortest-arc yaw turning toward movement direction
        const targetYaw = Math.atan2(nx, nz);
        let diff = targetYaw - group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        group.rotation.y += diff * Math.min(1, dt * 10.5);
      }

      // Scale walking clip playback subtly with speed for grounded footwork
      const walkAction = actionsRef.current.Walking;
      if (walkAction && activeAnimRef.current === 'Walking') {
        walkAction.timeScale = Math.max(0.65, Math.min(1.15, loco.speed / 2.5));
      }

      const doorDist = Math.hypot(group.position.x - -11.88, group.position.z - 5.4);
      const doorOpen = doorDist < 2.8 ? Math.max(0, Math.min(1, (2.8 - doorDist) / 1.4)) : 0;
      onWalkProgress?.(group.position, doorOpen, true);
    } else {
      // Keep glass doors responsive if player stands near entrance
      const doorDist = Math.hypot(group.position.x - -11.88, group.position.z - 5.4);
      const doorOpen = doorDist < 2.4 ? Math.max(0, Math.min(1, (2.4 - doorDist) / 1.2)) : 0;
      onWalkProgress?.(group.position, doorOpen, false);
    }

    playerPosRef?.current.copy(group.position);
    if (mixer) {
      mixer.update(dt);
    }
  });

  if (!rig) return null;

  return (
    <group ref={rootGroupRef}>
      {/* Mixamo cm-to-m scale (0.01 => ~1.72m tall, matching 0.75m desks & 2.4m doors) */}
      <group scale={[0.01, 0.01, 0.01]}>
        <primitive object={rig.scene} />
      </group>
    </group>
  );
}
