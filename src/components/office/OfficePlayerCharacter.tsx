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

const CDN_3D_BASE = (process.env.NEXT_PUBLIC_3D_ASSETS_BASE_URL || '').replace(/\/+$/, '');
const LOCAL_GLB_URL = '/models/player-character.glb';
const PRIMARY_GLB_URL = CDN_3D_BASE ? `${CDN_3D_BASE}/players/player-character.glb` : LOCAL_GLB_URL;

export interface OfficeCharacterAppearance {
  skinTone?: string;
  outfitColor?: string;
  hairstyle?: string;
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
    new THREE.Vector3(-17.8, 0, 5.4), // Outside compound gate
    new THREE.Vector3(-14.2, 0, 5.4), // Through open gate into courtyard
    new THREE.Vector3(-11.4, 0, 5.4), // Through Reception glass doors
    new THREE.Vector3(-8.4, 0, 4.9),  // Past Reception Lounge & Desk
    new THREE.Vector3(-0.9, 0, 4.4)   // Central terrazzo circulation spine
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
    // BU2 default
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
 * Integrates the existing `player-character.glb` rig into the 3D X3M Office at true
 * architectural scale (~1.72m tall). Pre-evaluates the animation mixer BEFORE first render
 * so the character NEVER displays a T-pose frame, and supports walking from the compound
 * gate -> Reception -> assigned Business Unit before settling into relaxed Idle.
 */
export function OfficePlayerCharacter({
  unitCode = 'BU2',
  shouldWalkIn = false,
  walkKey = 0,
  appearance,
  onWalkProgress,
  onArrive
}: {
  unitCode?: string;
  shouldWalkIn?: boolean;
  walkKey?: number;
  appearance?: OfficeCharacterAppearance;
  onWalkProgress?: (pos: THREE.Vector3, doorOpenAmount: number, isWalking: boolean) => void;
  onArrive?: () => void;
}) {
  const [rig, setRig] = useState<{ scene: THREE.Group; clips: THREE.AnimationClip[] } | null>(null);
  const rootGroupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const idleActionRef = useRef<THREE.AnimationAction | null>(null);
  const walkActionRef = useRef<THREE.AnimationAction | null>(null);

  const waypoints = useMemo(() => getArrivalWaypoints(unitCode), [unitCode]);
  const restingPose = useMemo(() => getStandingRestingPose(unitCode), [unitCode]);
  const walkState = useRef({
    walking: shouldWalkIn,
    wpIndex: 1,
    arrivedNotified: !shouldWalkIn
  });
  const tmpDir = useRef(new THREE.Vector3());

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

        // Pre-bind & pre-step animation BEFORE first render so T-pose NEVER shows even for 1 frame
        const mixer = new THREE.AnimationMixer(loaded.scene);
        mixerRef.current = mixer;

        const idleClip = loaded.clips.find((c) => c.name.toLowerCase() === 'idle') ?? loaded.clips[0] ?? null;
        const walkClip = loaded.clips.find((c) => c.name.toLowerCase() === 'walking') ?? null;

        idleActionRef.current = idleClip ? mixer.clipAction(idleClip) : null;
        walkActionRef.current = walkClip ? mixer.clipAction(walkClip) : null;

        if (shouldWalkIn && walkActionRef.current) {
          walkActionRef.current.reset().play();
          mixer.update(0.05);
        } else if (idleActionRef.current) {
          idleActionRef.current.reset().play();
          mixer.update(0.08); // Past bind frame into relaxed hands-by-side Idle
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

  // Reset walk-in sequence whenever walkKey or shouldWalkIn changes
  useEffect(() => {
    if (!rig || !mixerRef.current) return;
    walkState.current = {
      walking: shouldWalkIn,
      wpIndex: 1,
      arrivedNotified: !shouldWalkIn
    };

    const group = rootGroupRef.current;
    if (shouldWalkIn && walkActionRef.current) {
      if (group) {
        group.position.copy(waypoints[0]);
        group.rotation.set(0, Math.PI / 2, 0);
        group.updateMatrixWorld(true);
      }
      idleActionRef.current?.stop();
      walkActionRef.current.reset().fadeIn(0.15).play();
      mixerRef.current.update(0.03);
    } else if (idleActionRef.current) {
      if (group) {
        group.position.set(...restingPose.pos);
        group.rotation.set(0, restingPose.rotY, 0);
        group.updateMatrixWorld(true);
      }
      walkActionRef.current?.stop();
      idleActionRef.current.reset().fadeIn(0.2).play();
      mixerRef.current.update(0.06);
    }
  }, [rig, shouldWalkIn, walkKey, waypoints, restingPose]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (mixerRef.current) {
      mixerRef.current.update(dt);
    }

    const group = rootGroupRef.current;
    if (!group) return;

    const st = walkState.current;
    if (st.walking && st.wpIndex < waypoints.length) {
      const target = waypoints[st.wpIndex];
      const dir = tmpDir.current.subVectors(target, group.position);
      const dist = dir.length();
      const speed = 2.65;

      if (dist <= speed * dt) {
        group.position.copy(target);
        st.wpIndex += 1;
        if (st.wpIndex >= waypoints.length) {
          st.walking = false;
          // Crossfade seamlessly into relaxed hands-by-side Idle posture
          if (walkActionRef.current && idleActionRef.current) {
            idleActionRef.current.reset().play();
            walkActionRef.current.crossFadeTo(idleActionRef.current, 0.35, true);
          }
          group.rotation.y = restingPose.rotY;
          if (!st.arrivedNotified) {
            st.arrivedNotified = true;
            onArrive?.();
          }
        }
      } else {
        dir.normalize();
        group.position.addScaledVector(dir, speed * dt);
        const horizLen = Math.hypot(dir.x, dir.z);
        if (horizLen > 0.001) {
          const targetYaw = Math.atan2(dir.x, dir.z);
          // Smooth shortest-arc yaw interpolation
          let diff = targetYaw - group.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          group.rotation.y += diff * Math.min(1, dt * 10);
        }
      }

      // Compute entrance glass door opening proximity (x near -11.88, z near 5.4)
      const doorDist = Math.hypot(group.position.x - -11.88, group.position.z - 5.4);
      const doorOpen = doorDist < 2.8 ? Math.max(0, Math.min(1, (2.8 - doorDist) / 1.4)) : 0;
      onWalkProgress?.(group.position, doorOpen, st.walking);
    } else {
      onWalkProgress?.(group.position, 0, false);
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
