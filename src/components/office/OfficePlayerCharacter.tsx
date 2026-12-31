'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DRACOLoader, GLTFLoader } from 'three-stdlib';
import {
  getOutfitColorSwatch,
  getSkinToneHex,
  type OutfitColorValue,
  type SkinToneValue
} from '@/config/character-options';
import { getSurfaceHeightAt, resolveSlidingMovement } from './officeNavigation';
import type { EquippedLifestyleState } from './lifestyleCatalog';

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
  targetRotY?: number;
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
      new THREE.Vector3(3.4, 0.48, 15.6)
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
  if (unit === 'BU4') return { pos: [3.4, 0.48, 15.6], rotY: Math.PI / 2 };
  return { pos: [3.0, 0, -4.6], rotY: Math.PI / 2 };
}

function stripHorizontalRootMotion(clip: THREE.AnimationClip): THREE.AnimationClip {
  const cloned = clip.clone();
  for (const track of cloned.tracks) {
    if (track.name.toLowerCase().includes('hips') && track.name.endsWith('.position')) {
      const vals = track.values;
      for (let i = 0; i < vals.length; i += 3) {
        vals[i] = 0;     // Zero horizontal X drift
        vals[i + 2] = 0; // Zero forward Z root-motion lunge (keep vals[i + 1] natural vertical bob)
      }
    }
  }
  return cloned;
}

/**
 * Integrates `player-character.glb` into the 3D X3M Ideas HQ office with:
 * - Pre-evaluated animation mixer (zero T-pose flash)
 * - In-place stripped root-motion `Walking` clip for butter-smooth stride without skipping
 * - 4-state animation blending machine (`Idle`, `Walking`, `Sitting Idle`, `Typing`)
 * - Smooth acceleration/deceleration, shortest-arc turning, and ground elevation tracking
 * - Support for initial arrival, click/tap-to-move A* paths, and WASD / Arrow keys
 */
export function OfficePlayerCharacter({
  unitCode = 'BU2',
  shouldWalkIn = false,
  walkKey = 0,
  moveCommand = null,
  seatedState = null,
  activeProp = null,
  walkLoadingProgress = null,
  appearance,
  equippedLifestyle,
  playerPosRef,
  joystickRef,
  onWalkProgress,
  onArrive,
  onDestinationReached,
  onManualMoveStart,
  onManualMoveStop,
  onFirstMove
}: {
  unitCode?: string;
  shouldWalkIn?: boolean;
  walkKey?: number;
  moveCommand?: MoveCommand | null;
  seatedState?: {
    mode: 'sitting' | 'typing' | 'resting';
    seatPos: [number, number, number];
    seatRotY: number;
    standPos: [number, number, number];
  } | null;
  activeProp?: 'water' | 'coffee' | 'snooker' | 'phone' | 'eating' | 'chowdeck_bag' | null;
  walkLoadingProgress?: number | null;
  appearance?: OfficeCharacterAppearance;
  equippedLifestyle?: EquippedLifestyleState;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  joystickRef?: React.MutableRefObject<{ x: number; y: number }>;
  onWalkProgress?: (pos: THREE.Vector3, doorOpenAmount: number, isWalking: boolean) => void;
  onArrive?: () => void;
  onDestinationReached?: () => void;
  onManualMoveStart?: () => void;
  onManualMoveStop?: () => void;
  onFirstMove?: () => void;
}) {
  const { camera } = useThree();
  const [rig, setRig] = useState<{ scene: THREE.Group; clips: THREE.AnimationClip[] } | null>(null);
  const rootGroupRef = useRef<THREE.Group>(null);
  const postureGroupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<Record<CharacterAnimState, THREE.AnimationAction | null>>({
    Idle: null,
    Walking: null,
    'Sitting Idle': null,
    Typing: null
  });

  const tmpDir = useRef(new THREE.Vector3());

  useEffect(() => {
    propElapsedRef.current = 0;
    handAnchorValidRef.current = false;
  }, [activeProp]);
  const activeAnimRef = useRef<CharacterAnimState>('Idle');
  const initializedPlacementRef = useRef(false);
  const lastMoveIdRef = useRef<number>(0);
  const firstMoveFiredRef = useRef(false);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const wasManualMovingRef = useRef(false);
  const wasSeatedRef = useRef(false);
  const camFwdTmp = useRef(new THREE.Vector3());
  const camRightTmp = useRef(new THREE.Vector3());
  const moveVecTmp = useRef(new THREE.Vector3());

  const fireFirstMove = () => {
    if (!firstMoveFiredRef.current) {
      firstMoveFiredRef.current = true;
      onFirstMove?.();
    }
  };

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

  const rightArmBoneRef = useRef<THREE.Object3D | null>(null);
  const rightForeArmBoneRef = useRef<THREE.Object3D | null>(null);
  const rightHandBoneRef = useRef<THREE.Object3D | null>(null);
  const leftHandBoneRef = useRef<THREE.Object3D | null>(null);
  const headBoneRef = useRef<THREE.Object3D | null>(null);
  const shirtMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const pantMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const shoeMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const watchMeshRef = useRef<THREE.Object3D | null>(null);
  const ringMeshRef = useRef<THREE.Object3D | null>(null);
  const headsetMeshRef = useRef<THREE.Object3D | null>(null);
  const baseTopColorRef = useRef<THREE.Color>(new THREE.Color('#D32F2F'));
  const handAnchorRef = useRef<THREE.Vector3>(new THREE.Vector3(0.14, 0.88, 0.34));
  const handAnchorValidRef = useRef(false);
  const propElapsedRef = useRef(0);
  const handWorldTmp = useRef(new THREE.Vector3());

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
        baseTopColorRef.current = topColor.clone();

        rightArmBoneRef.current = null;
        rightForeArmBoneRef.current = null;
        rightHandBoneRef.current = null;
        leftHandBoneRef.current = null;
        headBoneRef.current = null;
        shirtMatRef.current = null;
        pantMatRef.current = null;
        shoeMatRef.current = null;
        if (watchMeshRef.current?.parent) watchMeshRef.current.parent.remove(watchMeshRef.current);
        if (ringMeshRef.current?.parent) ringMeshRef.current.parent.remove(ringMeshRef.current);
        if (headsetMeshRef.current?.parent) headsetMeshRef.current.parent.remove(headsetMeshRef.current);
        watchMeshRef.current = null;
        ringMeshRef.current = null;
        headsetMeshRef.current = null;

        loaded.scene.traverse((child) => {
          const lower = (child.name || '').toLowerCase();
          if ((child as THREE.Bone).isBone || lower.includes('arm') || lower.includes('hand') || lower.includes('head')) {
            if (!rightArmBoneRef.current && /rightarm$/.test(lower)) {
              rightArmBoneRef.current = child;
            } else if (!rightForeArmBoneRef.current && /rightforearm$/.test(lower)) {
              rightForeArmBoneRef.current = child;
            } else if (!rightHandBoneRef.current && /righthand$/.test(lower)) {
              rightHandBoneRef.current = child;
            } else if (!leftHandBoneRef.current && /lefthand$/.test(lower)) {
              leftHandBoneRef.current = child;
            } else if (!headBoneRef.current && /head$/.test(lower)) {
              headBoneRef.current = child;
            }
          }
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
            const mat = new THREE.MeshStandardMaterial({
              color: topColor,
              roughness: 0.68,
              metalness: 0.05
            });
            shirtMatRef.current = mat;
            mesh.material = mat;
          } else if (n.includes('pant')) {
            const mat = new THREE.MeshStandardMaterial({
              color: '#1F2937',
              roughness: 0.78,
              metalness: 0.04
            });
            pantMatRef.current = mat;
            mesh.material = mat;
          } else if (n.includes('shoe')) {
            const mat = new THREE.MeshStandardMaterial({
              color: '#F8FAFC',
              roughness: 0.45,
              metalness: 0.08
            });
            shoeMatRef.current = mat;
            mesh.material = mat;
          } else if (n.includes('hair')) {
            mesh.visible = false;
          }
        });

        const mixer = new THREE.AnimationMixer(loaded.scene);
        mixerRef.current = mixer;

        const findClip = (name: string) =>
          loaded.clips.find((c) => c.name.toLowerCase() === name.toLowerCase()) ?? null;

        const idleClip = findClip('Idle') ?? loaded.clips[0] ?? null;
        const rawWalkClip = findClip('Walking');
        const walkClip = rawWalkClip ? stripHorizontalRootMotion(rawWalkClip) : null;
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

  // Apply equipped Lifestyle & Marketplace outfits/accessories live onto the 3D character rig
  useEffect(() => {
    if (!rig) return;

    if (shirtMatRef.current) {
      if (equippedLifestyle?.shirt === 'fashion_henley_shirt') {
        shirtMatRef.current.color.set('#EDE4D8'); // Crisp cream Henley cotton
        shirtMatRef.current.roughness = 0.8;
      } else {
        shirtMatRef.current.color.copy(baseTopColorRef.current);
        shirtMatRef.current.roughness = 0.68;
      }
      shirtMatRef.current.needsUpdate = true;
    }

    if (pantMatRef.current) {
      if (equippedLifestyle?.pants === 'fashion_baggy_pants') {
        pantMatRef.current.color.set('#8A7966'); // Relaxed sand-khaki baggy drape
        pantMatRef.current.roughness = 0.86;
      } else {
        pantMatRef.current.color.set('#1F2937');
        pantMatRef.current.roughness = 0.78;
      }
      pantMatRef.current.needsUpdate = true;
    }

    if (shoeMatRef.current) {
      if (equippedLifestyle?.footwear === 'fashion_shoes') {
        shoeMatRef.current.color.set('#3B2418'); // Polished espresso loafers
        shoeMatRef.current.roughness = 0.24;
        shoeMatRef.current.metalness = 0.16;
      } else if (equippedLifestyle?.footwear === 'fashion_sneakers') {
        shoeMatRef.current.color.set('#F8FAFC'); // Fresh white low-top sneakers
        shoeMatRef.current.roughness = 0.4;
        shoeMatRef.current.metalness = 0.06;
      } else {
        shoeMatRef.current.color.set('#F8FAFC');
        shoeMatRef.current.roughness = 0.45;
        shoeMatRef.current.metalness = 0.08;
      }
      shoeMatRef.current.needsUpdate = true;
    }

    // Luxury Wrist Watch on left wrist/hand bone
    if (leftHandBoneRef.current && !watchMeshRef.current) {
      const watch = new THREE.Group();
      const strap = new THREE.Mesh(
        new THREE.TorusGeometry(0.036, 0.008, 8, 18),
        new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.4, metalness: 0.6 })
      );
      const bezel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.021, 0.021, 0.012, 16),
        new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.2, metalness: 0.9 })
      );
      bezel.position.set(0, 0.034, 0);
      watch.add(strap, bezel);
      watch.position.set(0, -0.02, 0);
      watch.rotation.set(Math.PI / 2, 0, 0);
      leftHandBoneRef.current.add(watch);
      watchMeshRef.current = watch;
    }
    if (watchMeshRef.current) {
      watchMeshRef.current.visible = equippedLifestyle?.watch === 'fashion_wristwatch';
    }

    // Statement Ring on right hand bone
    if (rightHandBoneRef.current && !ringMeshRef.current) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.013, 0.0045, 8, 16),
        new THREE.MeshStandardMaterial({
          color: '#FBBF24',
          roughness: 0.18,
          metalness: 0.95,
          emissive: '#78350F',
          emissiveIntensity: 0.25
        })
      );
      ring.position.set(0.015, 0.065, 0.01);
      ring.rotation.set(Math.PI / 2, 0, 0);
      rightHandBoneRef.current.add(ring);
      ringMeshRef.current = ring;
    }
    if (ringMeshRef.current) {
      ringMeshRef.current.visible = equippedLifestyle?.ring === 'fashion_rings';
    }

    // Noise-Canceling Headset on head bone
    if (headBoneRef.current && !headsetMeshRef.current) {
      const headset = new THREE.Group();
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.118, 0.011, 10, 24, Math.PI),
        new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.35, metalness: 0.55 })
      );
      band.position.set(0, 0.095, 0);
      const cupMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.3, metalness: 0.65 });
      const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.026, 16), cupMat);
      cupL.rotation.z = Math.PI / 2;
      cupL.position.set(-0.118, 0.088, 0);
      const cupR = cupL.clone();
      cupR.position.x = 0.118;
      headset.add(band, cupL, cupR);
      headBoneRef.current.add(headset);
      headsetMeshRef.current = headset;
    }
    if (headsetMeshRef.current) {
      headsetMeshRef.current.visible = equippedLifestyle?.headset === 'gadget_headset';
    }
  }, [rig, equippedLifestyle]);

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
      targetRotY: moveCommand.targetRotY ?? null,
      arrivedNotified: false
    };
    fireFirstMove();
    transitionToAnim('Walking', 0.2);
  }, [rig, moveCommand]);

  // WASD / Arrow-key navigation listener (yields when typing in inputs/textareas)
  useEffect(() => {
    const NAV_KEYS = new Set([
      'w', 'a', 's', 'd',
      'arrowup', 'arrowdown', 'arrowleft', 'arrowright'
    ]);
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const k = e.key.toLowerCase();
      if (!NAV_KEYS.has(k)) return;
      if (k.startsWith('arrow')) e.preventDefault();
      keysPressedRef.current.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };
    const onBlur = () => {
      keysPressedRef.current.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Synchronize seated / typing posture on assigned chair
  useEffect(() => {
    if (!rig || !rootGroupRef.current) return;
    const group = rootGroupRef.current;

    if (seatedState) {
      wasSeatedRef.current = true;
      locoRef.current.mode = 'idle';
      locoRef.current.waypoints = [];
      locoRef.current.speed = 0;
      group.position.set(...seatedState.seatPos);
      group.rotation.set(0, seatedState.seatRotY, 0);
      group.updateMatrixWorld(true);
      playerPosRef?.current.copy(group.position);

      if (seatedState.mode === 'typing' && actionsRef.current.Typing) {
        transitionToAnim('Typing', 0.24);
      } else if (actionsRef.current['Sitting Idle']) {
        transitionToAnim('Sitting Idle', 0.24);
      }
    } else if (wasSeatedRef.current) {
      wasSeatedRef.current = false;
      if (locoRef.current.mode === 'idle') {
        transitionToAnim('Idle', 0.24);
      }
    }
  }, [rig, seatedState, playerPosRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const mixer = mixerRef.current;
    const group = rootGroupRef.current;
    if (!group) return;

    const loco = locoRef.current;
    const keys = keysPressedRef.current;
    const keyFwd =
      (keys.has('w') || keys.has('arrowup') ? 1 : 0) -
      (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    const keyRight =
      (keys.has('d') || keys.has('arrowright') ? 1 : 0) -
      (keys.has('a') || keys.has('arrowleft') ? 1 : 0);

    const joyX = joystickRef?.current.x ?? 0;
    const joyY = joystickRef?.current.y ?? 0;
    const hasJoyInput = Math.hypot(joyX, joyY) > 0.08;
    const fwdInput = Math.max(-1, Math.min(1, keyFwd + (hasJoyInput ? joyY : 0)));
    const rightInput = Math.max(-1, Math.min(1, keyRight + (hasJoyInput ? joyX : 0)));
    const hasManualInput = Math.hypot(fwdInput, rightInput) > 0.08;

    if (hasManualInput) {
      fireFirstMove();
      if (!wasManualMovingRef.current) {
        wasManualMovingRef.current = true;
        loco.mode = 'idle';
        loco.waypoints = [];
        loco.arrivedNotified = true;
        if (wasSeatedRef.current && seatedState) {
          group.position.set(...seatedState.standPos);
          wasSeatedRef.current = false;
        }
        onManualMoveStart?.();
      }

      camera.getWorldDirection(camFwdTmp.current);
      camFwdTmp.current.y = 0;
      if (camFwdTmp.current.lengthSq() < 0.0001) {
        camFwdTmp.current.set(0, 0, -1);
      } else {
        camFwdTmp.current.normalize();
      }
      camRightTmp.current.set(-camFwdTmp.current.z, 0, camFwdTmp.current.x);

      moveVecTmp.current
        .set(0, 0, 0)
        .addScaledVector(camFwdTmp.current, fwdInput)
        .addScaledVector(camRightTmp.current, rightInput);
      const inputMag = Math.min(1, moveVecTmp.current.length());
      moveVecTmp.current.normalize();

      const maxManualSpeed = 2.65 * Math.max(0.45, inputMag);
      loco.speed = Math.min(maxManualSpeed, loco.speed + 10.0 * dt);
      const nextX = group.position.x + moveVecTmp.current.x * loco.speed * dt;
      const nextZ = group.position.z + moveVecTmp.current.z * loco.speed * dt;
      const resolved = resolveSlidingMovement(group.position.x, group.position.z, nextX, nextZ);

      group.position.x = resolved.x;
      group.position.z = resolved.z;
      group.position.y = getSurfaceHeightAt(resolved.x, resolved.z);

      const targetYaw = Math.atan2(moveVecTmp.current.x, moveVecTmp.current.z);
      let diff = targetYaw - group.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      group.rotation.y += diff * Math.min(1, dt * 11.0);

      transitionToAnim('Walking', 0.2);
      const doorDist = Math.hypot(group.position.x - -11.88, group.position.z - 5.4);
      const doorOpen = doorDist < 2.8 ? Math.max(0, Math.min(1, (2.8 - doorDist) / 1.4)) : 0;
      onWalkProgress?.(group.position, doorOpen, true);
    } else {
      if (wasManualMovingRef.current) {
        wasManualMovingRef.current = false;
        loco.speed = 0;
        transitionToAnim('Idle', 0.24);
        onManualMoveStop?.();
      }

      const isMoving = loco.mode !== 'idle' && loco.wpIndex < loco.waypoints.length;

      if (isMoving) {
        const target = loco.waypoints[loco.wpIndex];
        const isFinalSegment = loco.wpIndex === loco.waypoints.length - 1;

        const dir = tmpDir.current.subVectors(target, group.position);
        const horizDist = Math.hypot(dir.x, dir.z);

        let remainingTotal = horizDist;
        if (!isFinalSegment) {
          for (let i = loco.wpIndex; i < loco.waypoints.length - 1; i++) {
            remainingTotal += loco.waypoints[i].distanceTo(loco.waypoints[i + 1]);
          }
        }

        const maxSpeed = 2.65;
        const accel = 9.0;
        const decelZone = 0.85;
        const targetSpeed =
          remainingTotal < decelZone
            ? Math.max(0.75, maxSpeed * (remainingTotal / decelZone))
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

            transitionToAnim('Idle', 0.28);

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

          const targetYaw = Math.atan2(nx, nz);
          let diff = targetYaw - group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          group.rotation.y += diff * Math.min(1, dt * 10.5);
        }

        const doorDist = Math.hypot(group.position.x - -11.88, group.position.z - 5.4);
        const doorOpen = doorDist < 2.8 ? Math.max(0, Math.min(1, (2.8 - doorDist) / 1.4)) : 0;
        onWalkProgress?.(group.position, doorOpen, true);
      } else {
        const doorDist = Math.hypot(group.position.x - -11.88, group.position.z - 5.4);
        const doorOpen = doorDist < 2.4 ? Math.max(0, Math.min(1, (2.4 - doorDist) / 1.2)) : 0;
        onWalkProgress?.(group.position, doorOpen, false);
      }
    }

    playerPosRef?.current.copy(group.position);

    // Smoothly tilt torso/head forward onto desk when taking a break ("resting" mode)
    if (postureGroupRef.current) {
      const isResting = seatedState?.mode === 'resting';
      const targetPitch = isResting ? 0.54 : 0;
      const targetY = isResting ? -0.1 : 0;
      const targetZ = isResting ? 0.16 : 0;
      const blend = Math.min(1, dt * 6);
      postureGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        postureGroupRef.current.rotation.x,
        targetPitch,
        blend
      );
      postureGroupRef.current.position.y = THREE.MathUtils.lerp(
        postureGroupRef.current.position.y,
        targetY,
        blend
      );
      postureGroupRef.current.position.z = THREE.MathUtils.lerp(
        postureGroupRef.current.position.z,
        targetZ,
        blend
      );
    }

    if (mixer) {
      mixer.update(dt);
    }

    // Procedural right-arm + hand-bone posing for holding cup/mug, Chowdeck bag, or eating with fork
    propElapsedRef.current += dt;
    const pt = propElapsedRef.current;
    const arm = rightArmBoneRef.current;
    const foreArm = rightForeArmBoneRef.current;
    const hand = rightHandBoneRef.current;

    if (activeProp === 'water' || activeProp === 'coffee') {
      const isPouring = pt < 2.5;
      if (arm) {
        arm.rotation.x -= isPouring ? 0.92 : 1.15;
        arm.rotation.z -= 0.1;
      }
      if (foreArm) {
        foreArm.rotation.x -= isPouring ? 0.28 : 0.78;
      }
    } else if (activeProp === 'eating') {
      const bite = (Math.sin(pt * 3.8) + 1) * 0.5;
      if (arm) {
        arm.rotation.x -= THREE.MathUtils.lerp(0.62, 1.05, bite);
        arm.rotation.z -= 0.14;
      }
      if (foreArm) {
        foreArm.rotation.x -= THREE.MathUtils.lerp(0.32, 0.95, bite);
      }
    } else if (activeProp === 'chowdeck_bag') {
      if (arm) {
        arm.rotation.x -= 0.28;
        arm.rotation.z -= 0.08;
      }
    }

    if (activeProp && hand) {
      group.updateMatrixWorld(true);
      hand.getWorldPosition(handWorldTmp.current);
      group.worldToLocal(handWorldTmp.current);
      handAnchorRef.current.copy(handWorldTmp.current);
      handAnchorValidRef.current = true;
    } else {
      handAnchorValidRef.current = false;
    }
  });

  if (!rig) return null;

  return (
    <group ref={rootGroupRef}>
      {/* Mixamo cm-to-m scale (0.01 => ~1.72m tall, matching 0.75m desks & 2.4m doors) */}
      <group ref={postureGroupRef}>
        <group scale={[0.01, 0.01, 0.01]}>
          <primitive object={rig.scene} />
        </group>
      </group>
      {activeProp && (
        <CharacterActionProp
          kind={activeProp}
          handAnchorRef={handAnchorRef}
          handAnchorValidRef={handAnchorValidRef}
        />
      )}

      {/* Floating Loading Bar above Character during Outdoor Office Road Walk (no numeric timer) */}
      {typeof walkLoadingProgress === 'number' && (
        <Html position={[0, 2.26, 0]} center zIndexRange={[34, 0]}>
          <div className="pointer-events-none flex flex-col items-center gap-1 select-none">
            <div className="w-28 h-2.5 rounded-full bg-[#0B0F19]/90 border border-white/25 p-0.5 shadow-lg overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-300 transition-all duration-300"
                style={{ width: `${Math.max(4, Math.min(100, Math.round(walkLoadingProgress * 100)))}%` }}
              />
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

function CharacterActionProp({
  kind,
  handAnchorRef,
  handAnchorValidRef
}: {
  kind: 'water' | 'coffee' | 'snooker' | 'phone' | 'eating' | 'chowdeck_bag';
  handAnchorRef?: React.MutableRefObject<THREE.Vector3>;
  handAnchorValidRef?: React.MutableRefObject<boolean>;
}) {
  const propRef = useRef<THREE.Group>(null);
  const streamRef = useRef<THREE.Mesh>(null);
  const fillRef = useRef<THREE.Mesh>(null);
  const elapsedRef = useRef(0);

  useEffect(() => {
    elapsedRef.current = 0;
  }, [kind]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    elapsedRef.current += dt;
    const t = elapsedRef.current;

    if (kind === 'phone') {
      if (propRef.current) {
        propRef.current.position.y = 1.14 + Math.sin(t * 6.0) * 0.01;
        propRef.current.rotation.x = -0.45 + Math.sin(t * 4.5) * 0.04;
      }
      return;
    }

    if (kind === 'eating') {
      if (propRef.current) {
        if (handAnchorValidRef?.current && handAnchorRef?.current) {
          propRef.current.position.copy(handAnchorRef.current);
          propRef.current.position.y += 0.02;
          propRef.current.position.z += 0.04;
        } else {
          // Gentle fork-lift eating cycle while seated at desk
          const bite = (Math.sin(t * 3.8) + 1) * 0.5;
          propRef.current.position.set(
            0.14,
            THREE.MathUtils.lerp(0.84, 1.18, bite),
            THREE.MathUtils.lerp(0.38, 0.24, bite)
          );
        }
      }
      return;
    }

    if (kind === 'chowdeck_bag') {
      if (propRef.current) {
        if (handAnchorValidRef?.current && handAnchorRef?.current) {
          propRef.current.position.copy(handAnchorRef.current);
          propRef.current.position.y -= 0.14;
        }
        propRef.current.rotation.x = Math.sin(t * 6.5) * 0.14;
      }
      return;
    }

    if (kind === 'snooker') {
      if (propRef.current) {
        if (t < 0.92) {
          // Two smooth aiming practice strokes
          propRef.current.position.z = 0.34 - Math.sin(t * 6.8) * 0.14;
        } else if (t < 1.14) {
          // Crisp forward cue strike into the cue ball
          const p = (t - 0.92) / 0.22;
          propRef.current.position.z = THREE.MathUtils.lerp(0.2, 0.72, p * p);
        } else {
          // Follow-through hold
          propRef.current.position.z = THREE.MathUtils.lerp(propRef.current.position.z, 0.62, dt * 4);
        }
      }
      return;
    }

    // Water / Coffee dispensing at the dispenser tap (0..2.5s pour & fill -> 2.5..3.8s lift cup)
    const isPouring = t < 2.5;
    if (propRef.current) {
      if (handAnchorValidRef?.current && handAnchorRef?.current) {
        propRef.current.position.copy(handAnchorRef.current);
        propRef.current.position.y += 0.02;
        propRef.current.position.z += 0.035;
      } else if (isPouring) {
        propRef.current.position.set(0.06, 0.71, 0.44);
      } else {
        const liftP = Math.min(1, (t - 2.5) / 0.55);
        propRef.current.position.set(
          THREE.MathUtils.lerp(0.06, 0.14, liftP),
          THREE.MathUtils.lerp(0.71, 1.06, liftP),
          THREE.MathUtils.lerp(0.44, 0.3, liftP)
        );
      }
    }
    if (streamRef.current) {
      streamRef.current.visible = isPouring;
      streamRef.current.scale.y = 0.88 + Math.sin(t * 18.0) * 0.12;
    }
    if (fillRef.current) {
      const fillFrac = Math.min(1, Math.max(0.12, t / 2.4));
      fillRef.current.scale.y = fillFrac;
      fillRef.current.position.y = -0.055 + fillFrac * 0.048;
    }
  });

  if (kind === 'water') {
    return (
      <group ref={propRef} position={[0.06, 0.71, 0.44]}>
        {/* Reusable Translucent Water Cup / Flask */}
        <mesh castShadow>
          <cylinderGeometry args={[0.048, 0.038, 0.13, 14]} />
          <meshPhysicalMaterial color="#E0F2FE" transparent opacity={0.72} roughness={0.12} />
        </mesh>
        {/* Rising Water Level inside Cup */}
        <mesh ref={fillRef} position={[0, -0.04, 0]}>
          <cylinderGeometry args={[0.04, 0.034, 0.1, 12]} />
          <meshStandardMaterial color="#38BDF8" transparent opacity={0.88} roughness={0.15} />
        </mesh>
        {/* Animated Water Stream from Dispenser Tap */}
        <mesh ref={streamRef} position={[0, 0.12, 0.01]}>
          <cylinderGeometry args={[0.008, 0.011, 0.15, 8]} />
          <meshStandardMaterial color="#7DD3FC" emissive="#38BDF8" emissiveIntensity={0.45} transparent opacity={0.85} />
        </mesh>
      </group>
    );
  }

  if (kind === 'coffee') {
    return (
      <group ref={propRef} position={[0.06, 0.71, 0.44]}>
        {/* X3M Ceramic Coffee Mug + Handle */}
        <mesh castShadow>
          <cylinderGeometry args={[0.048, 0.042, 0.115, 14]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.28} />
        </mesh>
        <mesh position={[-0.052, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.024, 0.006, 8, 12]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.28} />
        </mesh>
        {/* Rising Hot Coffee Level inside Mug */}
        <mesh ref={fillRef} position={[0, -0.035, 0]}>
          <cylinderGeometry args={[0.041, 0.038, 0.09, 12]} />
          <meshStandardMaterial color="#3E2723" roughness={0.2} />
        </mesh>
        {/* Animated Espresso Pour Stream */}
        <mesh ref={streamRef} position={[0, 0.115, 0.01]}>
          <cylinderGeometry args={[0.007, 0.009, 0.14, 8]} />
          <meshStandardMaterial color="#5D4037" transparent opacity={0.9} />
        </mesh>
      </group>
    );
  }

  if (kind === 'phone') {
    return (
      <group ref={propRef} position={[0.04, 1.14, 0.34]} rotation={[-0.45, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.075, 0.14, 0.012]} />
          <meshStandardMaterial color="#0F172A" roughness={0.3} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, -0.007]}>
          <planeGeometry args={[0.065, 0.125]} />
          <meshStandardMaterial color="#10B981" emissive="#0C513F" emissiveIntensity={1.1} />
        </mesh>
      </group>
    );
  }

  if (kind === 'eating') {
    return (
      <group ref={propRef} position={[0.14, 0.9, 0.34]} rotation={[0.4, 0, 0.2]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.006, 0.007, 0.2, 6]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* Bite of Smokey Jollof on the fork tip */}
        <mesh position={[0, 0.1, 0]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial color="#DC582A" roughness={0.7} />
        </mesh>
      </group>
    );
  }

  if (kind === 'chowdeck_bag') {
    return (
      <group ref={propRef} position={[0.24, 0.72, 0.12]}>
        <mesh castShadow>
          <boxGeometry args={[0.16, 0.22, 0.11]} />
          <meshStandardMaterial color="#0C513F" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.02, 0.058]}>
          <boxGeometry args={[0.11, 0.035, 0.004]} />
          <meshStandardMaterial color="#FFC501" roughness={0.45} />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={propRef} position={[0.1, 0.87, 0.34]} rotation={[Math.PI / 2 - 0.04, 0, 0]}>
      {/* Championship Snooker Cue Stick with Chalked Tip */}
      <mesh castShadow>
        <cylinderGeometry args={[0.008, 0.016, 1.42, 8]} />
        <meshStandardMaterial color="#D6B083" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.715, 0]}>
        <cylinderGeometry args={[0.0085, 0.0085, 0.018, 8]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.6} />
      </mesh>
    </group>
  );
}
