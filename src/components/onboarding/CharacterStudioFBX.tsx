'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { DRACOLoader, GLTFLoader } from 'three-stdlib';
import { Pencil, RotateCcw, Sparkles, Play, Pause } from 'lucide-react';
import {
  getBottomHex,
  getOutfitColorSwatch,
  getShoeHex,
  getSkinToneHex,
  type AccessoryValue,
  type BottomKeyValue,
  type BuildValue,
  type FabricValue,
  type FaceSliders,
  type GenderPresentationValue,
  type HairstyleValue,
  type HeadwearValue,
  type OutfitColorValue,
  type ShoeKeyValue,
  type SkinToneValue,
  type TopKeyValue
} from '@/config/character-options';

const CDN_3D_BASE = (process.env.NEXT_PUBLIC_3D_ASSETS_BASE_URL || '').replace(/\/+$/, '');
const LOCAL_GLB_URL = '/models/player-character.glb';
const PRIMARY_GLB_URL = CDN_3D_BASE ? `${CDN_3D_BASE}/players/player-character.glb` : LOCAL_GLB_URL;

export type FBXStudioAnim = 'Idle' | 'Walking';
export type StudioCameraFocus = 'full' | 'head' | 'face';

export interface CharacterStudioFBXProps {
  displayName: string;
  gender: GenderPresentationValue;
  skinTone: SkinToneValue;
  build: BuildValue;
  height: number;
  face: FaceSliders;
  hairstyle: HairstyleValue;
  topKey: TopKeyValue;
  bottomKey: BottomKeyValue;
  shoeKey: ShoeKeyValue;
  headwear: HeadwearValue;
  outfitColor: OutfitColorValue;
  secondColor: OutfitColorValue;
  fabric: FabricValue;
  accessories: AccessoryValue[];
  trackName?: string;
  activeAnim: FBXStudioAnim;
  cameraFocus?: StudioCameraFocus;
  onToggleAnim: () => void;
  onRandomize: () => void;
  onTagClick: () => void;
}

// =============================================================================
// Module-level singleton Draco GLB loader cache (character + all animations in 1.01 MB)
// =============================================================================
interface LoadedCharacterBundle {
  model: THREE.Group;
  clips: Record<string, THREE.AnimationClip>;
}

let cachedBundlePromise: Promise<LoadedCharacterBundle> | null = null;
const progressListeners = new Set<(pct: number, label: string) => void>();

function loadGlbFromUrl(loader: GLTFLoader, url: string): Promise<LoadedCharacterBundle> {
  return new Promise<LoadedCharacterBundle>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        const clips: Record<string, THREE.AnimationClip> = {};
        for (const clip of gltf.animations ?? []) {
          if (clip.name) clips[clip.name] = clip;
        }
        progressListeners.forEach((cb) => cb(100, 'Character ready'));
        resolve({ model: gltf.scene, clips });
      },
      (xhr) => {
        if (xhr.lengthComputable && xhr.total > 0) {
          const pct = Math.min(99, Math.max(4, Math.round((xhr.loaded / xhr.total) * 100)));
          progressListeners.forEach((cb) => cb(pct, `Loading X3M 3D Character · ${pct}%`));
        } else if (xhr.loaded > 0) {
          const kb = Math.round(xhr.loaded / 1024);
          const pct = Math.min(96, Math.round((xhr.loaded / (1.05 * 1024 * 1024)) * 100));
          progressListeners.forEach((cb) => cb(pct, `Loading X3M 3D Character · ${kb} KB`));
        }
      },
      (err) => reject(err)
    );
  });
}

function loadCharacterBundleOnce(): Promise<LoadedCharacterBundle> {
  if (!cachedBundlePromise) {
    cachedBundlePromise = (async () => {
      const dracoLoader = new DRACOLoader();
      dracoLoader.setDecoderPath('/draco/');
      const loader = new GLTFLoader();
      loader.setDRACOLoader(dracoLoader);

      try {
        return await loadGlbFromUrl(loader, PRIMARY_GLB_URL);
      } catch (cdnErr) {
        if (PRIMARY_GLB_URL !== LOCAL_GLB_URL) {
          return await loadGlbFromUrl(loader, LOCAL_GLB_URL);
        }
        cachedBundlePromise = null;
        throw cdnErr;
      } finally {
        dracoLoader.dispose();
      }
    })().catch((err) => {
      cachedBundlePromise = null;
      throw err;
    });
  }
  return cachedBundlePromise;
}

export function preloadCharacterBundle(): void {
  if (typeof window !== 'undefined') {
    void loadCharacterBundleOnce().catch(() => {});
  }
}

function findRigNode(root: THREE.Object3D, suffix: string): THREE.Object3D | null {
  const target = suffix.toLowerCase();
  const matches: THREE.Object3D[] = [];

  root.traverse((obj) => {
    if (!obj.name) return;
    // Strip Mixamo prefix (mixamorig4: / mixamorig4) AND GLTFLoader duplicate suffix (_1, _2, ...)
    const clean = obj.name
      .toLowerCase()
      .replace(/^mixamorig\d*:?/, '')
      .replace(/_\d+$/, '');
    if (clean === target) {
      matches.push(obj);
    }
  });

  if (matches.length === 0) return null;
  if (matches.length === 1) return matches[0];

  // GLB exports of multi-skin Mixamo FBXs nest duplicate Head/Neck nodes (e.g. animated parent Object3D
  // whose parent is Neck, wrapping inner skin Bone copies). Prefer the node on the real skeleton hierarchy
  // whose parent has a different semantic name (the animated driver node) and sits at true head height.
  const tmp = new THREE.Vector3();
  let best = matches[0];
  let bestScore = -Infinity;
  for (const obj of matches) {
    obj.getWorldPosition(tmp);
    const parentClean = (obj.parent?.name || '')
      .toLowerCase()
      .replace(/^mixamorig\d*:?/, '')
      .replace(/_\d+$/, '');
    const isDriverNode = parentClean !== '' && parentClean !== target ? 1e6 : 0;
    const score = isDriverNode + tmp.y * 1000 + tmp.lengthSq();
    if (score > bestScore) {
      bestScore = score;
      best = obj;
    }
  }
  return best;
}

/**
 * GLB textures converted from Mixamo FBX (flipY=true) are loaded by GLTFLoader as ImageBitmap with flipY=false.
 * WebGL2 ignores tex.flipY on ImageBitmap, so flipping V via repeat/offset restores exact FBX UV alignment.
 */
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

const BUILD_PROFILES: Record<BuildValue, { sx: number; sz: number }> = {
  slim: { sx: 0.91, sz: 0.92 },
  average: { sx: 1.0, sz: 1.0 },
  athletic: { sx: 1.07, sz: 1.02 },
  curvy: { sx: 1.05, sz: 1.08 },
  broad: { sx: 1.13, sz: 1.1 }
};

/**
 * Clean procedural fabric texture for Tops (Plain, Stripes, Check).
 */
function createTopTexture(
  primaryHex: string,
  secondaryHex: string,
  fabric: FabricValue
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, size, size);

  if (fabric === 'stripes') {
    ctx.fillStyle = secondaryHex;
    ctx.globalAlpha = 0.72;
    for (let x = 0; x < size; x += 28) {
      ctx.fillRect(x, 0, 7, size);
    }
    ctx.globalAlpha = 1;
  } else if (fabric === 'check') {
    ctx.fillStyle = secondaryHex;
    ctx.globalAlpha = 0.48;
    for (let x = 0; x < size; x += 28) ctx.fillRect(x, 0, 6, size);
    for (let y = 0; y < size; y += 28) ctx.fillRect(0, y, size, 6);
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < size; y += 4) ctx.fillRect(0, y, size, 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBottomTexture(bottomKey: BottomKeyValue): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = getBottomHex(bottomKey);
  ctx.fillRect(0, 0, size, size);

  if (bottomKey === 'lagos_denim') {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = -size; i < size * 2; i += 6) ctx.fillRect(i, 0, 2, size);
  } else if (bottomKey === 'cargo_shorts') {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < size; y += 14) ctx.fillRect(0, y, size, 1.5);
  } else if (bottomKey === 'street_joggers') {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, 0, 10, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// =============================================================================
// Bind-Pose Shaders:
//   1. Body: exact PBR skin color matching forearms/calves + 6 Gaussian face sliders + eye preservation
//   2. Coat (Tops): vertex arm slimming + cuff lip for true short sleeves + unified skin PBR on forearms
//   3. Pants (Bottoms): vertex calf slimming + knee hem + crew socks + unified skin PBR on calves
//   4. Shoes: multi-zone shoe anatomy
// =============================================================================
interface BodyShaderUniforms {
  uSkinColor: { value: THREE.Color };
  uHairMode: { value: number }; // 0=clean_shave, 1=low_cut, 2=waves_360, 3=base_hairline
  uJaw: { value: number };
  uCheeks: { value: number };
  uNose: { value: number };
  uLips: { value: number };
  uEyes: { value: number };
  uChin: { value: number };
}

/**
 * Tags connected eyeball shells inside `Ch41_Body` with a per-vertex `aIsEye` attribute (1.0)
 * so the body shader leaves spherical eyeballs untouched while shading 100% of eyelids & face skin cleanly.
 */
function tagBodyEyeballAttribute(geometry: THREE.BufferGeometry): void {
  if (geometry.getAttribute('aIsEye')) return;
  const pos = geometry.getAttribute('position');
  if (!pos) return;

  const n = pos.count;
  const keyMap = new Map<string, number>();
  const vertToNode = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const key = `${Math.round(pos.getX(i) * 100)},${Math.round(pos.getY(i) * 100)},${Math.round(pos.getZ(i) * 100)}`;
    let id = keyMap.get(key);
    if (id === undefined) {
      id = keyMap.size;
      keyMap.set(key, id);
    }
    vertToNode[i] = id;
  }

  const numNodes = keyMap.size;
  const parent = new Int32Array(numNodes);
  for (let i = 0; i < numNodes; i++) parent[i] = i;

  const find = (x: number): number => {
    let cur = x;
    while (parent[cur] !== cur) {
      parent[cur] = parent[parent[cur]];
      cur = parent[cur];
    }
    return cur;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };

  const index = geometry.getIndex();
  const triCount = index ? Math.floor(index.count / 3) : Math.floor(n / 3);
  for (let t = 0; t < triCount; t++) {
    const a = index ? index.getX(t * 3) : t * 3;
    const b = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const c = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    union(vertToNode[a], vertToNode[b]);
    union(vertToNode[b], vertToNode[c]);
  }

  const bounds = new Map<
    number,
    { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }
  >();
  for (let i = 0; i < n; i++) {
    const root = find(vertToNode[i]);
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const b = bounds.get(root);
    if (!b) {
      bounds.set(root, { minX: x, maxX: x, minY: y, maxY: y, minZ: z, maxZ: z });
    } else {
      if (x < b.minX) b.minX = x;
      if (x > b.maxX) b.maxX = x;
      if (y < b.minY) b.minY = y;
      if (y > b.maxY) b.maxY = y;
      if (z < b.minZ) b.minZ = z;
      if (z > b.maxZ) b.maxZ = z;
    }
  }

  const eyeRoots = new Set<number>();
  bounds.forEach((b, root) => {
    const dx = b.maxX - b.minX;
    const dy = b.maxY - b.minY;
    if (
      b.minY > 158.0 &&
      b.maxY < 167.0 &&
      b.minZ > 9.0 &&
      dx > 1.0 &&
      dx < 5.0 &&
      dy > 1.0 &&
      dy < 5.0
    ) {
      eyeRoots.add(root);
    }
  });

  const isEyeAttr = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    isEyeAttr[i] = eyeRoots.has(find(vertToNode[i])) ? 1.0 : 0.0;
  }
  geometry.setAttribute('aIsEye', new THREE.BufferAttribute(isEyeAttr, 1));
}

function buildBodyMaterial(origMat: THREE.MeshPhongMaterial | THREE.MeshStandardMaterial): {
  material: THREE.MeshStandardMaterial;
  uniforms: BodyShaderUniforms;
} {
  const uniforms: BodyShaderUniforms = {
    uSkinColor: { value: new THREE.Color('#734328') },
    uHairMode: { value: 1 },
    uJaw: { value: 0 },
    uCheeks: { value: 0 },
    uNose: { value: 0 },
    uLips: { value: 0 },
    uEyes: { value: 0 },
    uChin: { value: 0 }
  };

  fixGlbTextureFlip(origMat.map);
  fixGlbTextureFlip(origMat.normalMap);

  const material = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    map: origMat.map ?? null,
    normalMap: origMat.normalMap ?? null,
    normalScale: origMat.normalScale ? origMat.normalScale.clone() : new THREE.Vector2(1, 1),
    roughness: 0.56,
    metalness: 0.04
  });

  const scalpHelperGLSL = `
    float x3mScalpMask(vec3 p, out float hLineY) {
      float frontF = smoothstep(-2.0, 11.0, p.z);
      hLineY = mix(156.8, 167.2, frontF);
      float tMask = smoothstep(4.6, 6.2, abs(p.x)) * smoothstep(11.8, 7.5, p.z) * smoothstep(2.5, 6.0, p.z);
      hLineY -= tMask * 1.4;
      float eKeep = smoothstep(7.1, 7.7, abs(p.x)) * smoothstep(164.5, 163.2, p.y) * smoothstep(1.0, 2.5, p.z) * smoothstep(6.8, 5.2, p.z);
      return smoothstep(hLineY - 0.35, hLineY + 0.35, p.y) * smoothstep(155.0, 156.5, p.y) * (1.0 - eKeep);
    }
  `;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aIsEye;
        varying float vIsEye;
        varying vec3 vBindPos;
        uniform float uHairMode;
        uniform float uJaw;
        uniform float uCheeks;
        uniform float uNose;
        uniform float uLips;
        uniform float uEyes;
        uniform float uChin;
        ${scalpHelperGLSL}`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vIsEye = aIsEye;
        vBindPos = position;
        // Gaussian facial sculpting on Ch41_Body head vertices (y > 151.0, front z > 1.0), leaving eyeballs spherical
        if (aIsEye < 0.5 && position.y > 151.0 && position.z > 1.0) {
          float sx = sign(position.x);
          float ax = abs(position.x);

          // 1. Jaw width (y ~ 155.5, lower outer jaw)
          float dJaw = exp(-pow((position.y - 155.5) / 2.2, 2.0) - pow((ax - 4.8) / 2.6, 2.0));
          transformed.x += sx * uJaw * 1.15 * dJaw;

          // 2. Cheeks fullness (cheekbones at +/-5.2, y ~ 160.0, z ~ 9.5)
          float dCheek = exp(-pow((ax - 5.2) / 2.4, 2.0) - pow((position.y - 160.0) / 2.2, 2.0) - pow((position.z - 9.5) / 3.5, 2.0));
          transformed.x += sx * uCheeks * 0.9 * dCheek;
          transformed.z += uCheeks * 0.75 * dCheek;

          // 3. Nose width (y ~ 160.0, front bridge/nostrils z ~ 14.5)
          float dNose = exp(-pow(ax / 2.0, 2.0) - pow((position.y - 159.8) / 1.8, 2.0) - pow((position.z - 14.2) / 2.2, 2.0));
          transformed.x += sx * uNose * 0.65 * dNose;

          // 4. Lips fullness (mouth at y ~ 157.0, z ~ 13.6)
          float dLips = exp(-pow(ax / 2.4, 2.0) - pow((position.y - 157.0) / 1.1, 2.0) - pow((position.z - 13.6) / 2.0, 2.0));
          transformed.z += uLips * 0.72 * dLips;
          transformed.y += sign(position.y - 157.0) * uLips * 0.25 * dLips;

          // 5. Eye size / brow socket lift (eyes at +/-3.0, y ~ 162.6, z ~ 12.2)
          float dyEye = position.y - 162.6;
          float dEye = exp(-pow((ax - 3.0) / 1.7, 2.0) - pow(dyEye / 1.2, 2.0) - pow((position.z - 12.2) / 2.2, 2.0));
          transformed.y += sign(dyEye) * uEyes * 0.45 * dEye;
          transformed.x += sign(ax - 3.0) * sx * uEyes * 0.35 * dEye;

          // 6. Chin prominence & drop (y ~ 153.6, z ~ 12.2)
          float dChin = exp(-pow(ax / 2.5, 2.0) - pow((position.y - 153.6) / 1.7, 2.0) - pow((position.z - 12.0) / 2.6, 2.0));
          transformed.z += uChin * 0.95 * dChin;
          transformed.y -= uChin * 0.45 * dChin;
        }

        // Physical 3D scalp volume for Low Cut (even cropped buzz) vs 360 Waves (concentric ridges)
        if (aIsEye < 0.5 && position.y > 155.0) {
          float vHLineY = 167.2;
          float vScalp = x3mScalpMask(position, vHLineY);
          if (uHairMode > 0.5 && uHairMode < 1.5) {
            float vSideBack = 1.0 - smoothstep(7.5, 11.5, position.z);
            float vFadeCov = mix(1.0, smoothstep(vHLineY + 0.2, vHLineY + 4.2, position.y), vSideBack * 0.82);
            transformed += normal * (0.32 * vScalp * vFadeCov);
          } else if (uHairMode > 1.5 && uHairMode < 2.5) {
            vec3 dCr = position - vec3(0.0, 172.2, -0.8);
            float rDist = length(vec3(dCr.x * 1.05, dCr.y * 0.82, dCr.z * 1.0));
            float wCrest = 0.5 + 0.5 * sin(rDist * 4.2);
            transformed += normal * ((0.28 + 0.11 * wCrest) * vScalp);
          }
        }`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vIsEye;
        varying vec3 vBindPos;
        uniform vec3 uSkinColor;
        uniform float uHairMode;
        ${scalpHelperGLSL}`
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec4 sampledDiffuseColor = texture2D( map, vMapUv );
        #else
          vec4 sampledDiffuseColor = vec4( 0.36, 0.36, 0.36, 1.0 );
        #endif

        // Preserve discrete eyeball shells untouched while shading 100% of eyelids, face skin, and scalp hairstyles
        if (vIsEye > 0.5) {
          diffuseColor *= sampledDiffuseColor;
        } else {
          float lum = dot(sampledDiffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          float detail = clamp(lum / 0.36, 0.52, 1.18);

          float fHLineY = 167.2;
          float fScalp = (vBindPos.y > 155.0) ? x3mScalpMask(vBindPos, fHLineY) : 0.0;

          // Clean Shave: remove baked dark scalp hair paint so bald dome matches exact skin tone seamlessly
          if (uHairMode < 0.5) {
            detail = mix(detail, 1.0, fScalp * 0.96);
          }

          // Smooth out baked collar/neck shadow mark on lower neck (y 145.8..152.2)
          float neckSmooth = smoothstep(152.2, 148.0, vBindPos.y);
          detail = mix(detail, max(detail, 0.96), neckSmooth * 0.88);

          vec3 skinFinal = uSkinColor * detail;

          float ax = abs(vBindPos.x);
          float lipMask = exp(-pow(ax / 2.2, 2.0) - pow((vBindPos.y - 156.9) / 0.85, 2.0)) * smoothstep(11.8, 13.0, vBindPos.z);
          skinFinal = mix(skinFinal, skinFinal * vec3(0.76, 0.62, 0.62), lipMask * 0.62);

          if (fScalp > 0.001) {
            if (uHairMode > 0.5 && uHairMode < 1.5) {
              // Low Cut: crisp barbershop line-up + gradual skin-fade taper on lower sides/nape + matte coil grain
              float sideBack = 1.0 - smoothstep(7.5, 11.5, vBindPos.z);
              float fadeCov = mix(1.0, smoothstep(fHLineY + 0.2, fHLineY + 4.2, vBindPos.y), sideBack * 0.82);
              float grain = fract(sin(dot(floor(vBindPos.xz * 12.0 + vBindPos.y * 8.0), vec2(12.9898, 78.233))) * 43758.5453);
              vec3 buzzCol = vec3(0.055, 0.042, 0.036) * (0.82 + 0.36 * grain);
              skinFinal = mix(skinFinal, buzzCol, fScalp * fadeCov);
            } else if (uHairMode > 1.5 && uHairMode < 2.5) {
              // 360 Waves: deep concentric silk ripples radiating from crown whorl with high-contrast glossy crests
              vec3 dCr = vBindPos - vec3(0.0, 172.2, -0.8);
              float rDist = length(vec3(dCr.x * 1.05, dCr.y * 0.82, dCr.z * 1.0));
              float wCrest = 0.5 + 0.5 * sin(rDist * 4.2);
              float wSharp = pow(wCrest, 1.45);
              vec3 waveCol = mix(vec3(0.018, 0.014, 0.012), vec3(0.165, 0.128, 0.106), wSharp);
              skinFinal = mix(skinFinal, waveCol, fScalp);
            } else if (uHairMode >= 2.5) {
              // Sculpted hairstyles / headwear: clean dark base hairline underneath
              skinFinal = mix(skinFinal, vec3(0.048, 0.038, 0.032), fScalp * 0.92);
            }
          }

          diffuseColor.rgb = skinFinal;
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        if (vIsEye < 0.5 && vBindPos.y > 155.0) {
          float rHLineY = 167.2;
          float rScalp = x3mScalpMask(vBindPos, rHLineY);
          if (rScalp > 0.001) {
            if (uHairMode < 0.5) {
              // Clean Shave: smooth natural bald-scalp specular sheen
              roughnessFactor = mix(roughnessFactor, 0.34, rScalp * 0.85);
            } else if (uHairMode < 1.5) {
              // Low Cut: velvet-matte barbershop buzz
              float rSideBack = 1.0 - smoothstep(7.5, 11.5, vBindPos.z);
              float rFadeCov = mix(1.0, smoothstep(rHLineY + 0.2, rHLineY + 4.2, vBindPos.y), rSideBack * 0.82);
              roughnessFactor = mix(roughnessFactor, 0.92, rScalp * rFadeCov);
            } else if (uHairMode < 2.5) {
              // 360 Waves: silky brushed pomade shine on wave crests
              vec3 rdCr = vBindPos - vec3(0.0, 172.2, -0.8);
              float rrDist = length(vec3(rdCr.x * 1.05, rdCr.y * 0.82, rdCr.z * 1.0));
              float rwSharp = pow(0.5 + 0.5 * sin(rrDist * 4.2), 1.45);
              roughnessFactor = mix(roughnessFactor, mix(0.68, 0.20, rwSharp), rScalp);
            } else {
              roughnessFactor = mix(roughnessFactor, 0.88, rScalp);
            }
          }
        }`
      );
  };
  material.customProgramCacheKey = () => 'x3m_body_v6';
  return { material, uniforms };
}

interface CoatShaderUniforms {
  uSkinColor: { value: THREE.Color };
  uAccentColor: { value: THREE.Color };
  uShortSleeve: { value: number };
  uTopStyle: { value: number }; // 0=plain_tee, 1=studio_polo, 2=long_sleeve, 3=button_down
  uSleeveCutoffX: { value: number };
  uMinY: { value: number };
  uMaxY: { value: number };
  uCenterZ: { value: number };
}

function buildCoatMaterial(bbox: THREE.Box3): {
  material: THREE.MeshStandardMaterial;
  uniforms: CoatShaderUniforms;
} {
  const uniforms: CoatShaderUniforms = {
    uSkinColor: { value: new THREE.Color('#734328') },
    uAccentColor: { value: new THREE.Color('#EFECE6') },
    uShortSleeve: { value: 1.0 },
    uTopStyle: { value: 0.0 },
    uSleeveCutoffX: { value: 35.5 }, // exact mid-bicep cutoff measured from Ch41_Coat
    uMinY: { value: bbox.min.y },
    uMaxY: { value: bbox.max.y },
    uCenterZ: { value: (bbox.min.z + bbox.max.z) * 0.5 }
  };

  const material = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.72,
    metalness: 0.04
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vBindPos;
        uniform float uShortSleeve;
        uniform float uSleeveCutoffX;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vBindPos = position;
        // True anatomical arm slimming when short sleeves are active:
        // Slight open cuff flare right before cutoff, then smooth shrink to exact bare forearm/wrist proportions!
        if (uShortSleeve > 0.5) {
          float ax = abs(position.x);
          float sleeveLip = smoothstep(uSleeveCutoffX - 2.0, uSleeveCutoffX - 0.3, ax) * (1.0 - smoothstep(uSleeveCutoffX - 0.1, uSleeveCutoffX + 1.1, ax));
          float bareMask = smoothstep(uSleeveCutoffX - 0.2, uSleeveCutoffX + 1.8, ax);
          float wristTaper = smoothstep(42.0, 64.5, ax);
          float bareScale = mix(0.68, 0.54, wristTaper);
          float rScale = mix(1.0 + 0.055 * sleeveLip, bareScale, bareMask);
          transformed.y = 138.4 + (transformed.y - 138.4) * rScale;
          transformed.z = -1.9 + (transformed.z + 1.9) * rScale;
        }`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vBindPos;
        uniform vec3 uSkinColor;
        uniform vec3 uAccentColor;
        uniform float uShortSleeve;
        uniform float uTopStyle;
        uniform float uSleeveCutoffX;
        uniform float uMinY;
        uniform float uMaxY;
        uniform float uCenterZ;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float hSpan = max(uMaxY - uMinY, 0.001);
        float yNorm = (vBindPos.y - uMinY) / hSpan;
        float absX = abs(vBindPos.x);

        // 1. TRUE SHORT SLEEVES (Plain Tee & Studio Polo)
        if (uShortSleeve > 0.5) {
          if (absX > uSleeveCutoffX) {
            // Exact matching skin tone for bare upper/lower forearm
            diffuseColor.rgb = uSkinColor;
          } else if (absX > uSleeveCutoffX - 1.4) {
            // Crisp stitched sleeve hem + cast shadow under cuff
            diffuseColor.rgb *= 0.78;
          }
        }

        // 2. STUDIO POLO (uTopStyle == 1): crisp folded collar + neat 2-button upper placket
        if (uTopStyle > 0.5 && uTopStyle < 1.5 && absX <= uSleeveCutoffX) {
          if (yNorm > 0.87 && absX < 18.0) {
            diffuseColor.rgb = mix(diffuseColor.rgb * 0.82, uAccentColor, 0.38);
          }
          if (vBindPos.z > uCenterZ && absX < 2.6 && yNorm > 0.62 && yNorm < 0.89) {
            diffuseColor.rgb = mix(diffuseColor.rgb, uAccentColor, 0.45);
            float b1 = length(vec2(absX, (yNorm - 0.78) * hSpan));
            float b2 = length(vec2(absX, (yNorm - 0.69) * hSpan));
            if (b1 < 0.95 || b2 < 0.95) {
              diffuseColor.rgb = vec3(0.96, 0.96, 0.97);
            }
          }
        }

        // 3. BUTTON-DOWN SHIRT (uTopStyle == 3): crisp collar + full vertical placket + 5 buttons + cuffs
        if (uTopStyle > 2.5) {
          if (yNorm > 0.88 && absX < 18.5) {
            diffuseColor.rgb = mix(diffuseColor.rgb * 0.85, uAccentColor, 0.4);
          }
          if (vBindPos.z > uCenterZ && absX < 2.4 && yNorm > 0.04 && yNorm < 0.90) {
            diffuseColor.rgb = mix(diffuseColor.rgb * 0.92, uAccentColor, 0.38);
            float btnSpacing = 0.16;
            float relY = mod(yNorm - 0.08, btnSpacing) - btnSpacing * 0.5;
            float btnDist = length(vec2(absX, relY * hSpan));
            if (btnDist < 0.85 && yNorm > 0.12 && yNorm < 0.86) {
              diffuseColor.rgb = vec3(0.97, 0.97, 0.98);
            }
          }
          if (absX > 57.0) {
            diffuseColor.rgb = mix(diffuseColor.rgb, uAccentColor, 0.32);
          }
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        // Match bare forearm skin roughness (0.56) cleanly so arms match hands/face, never cloth!
        if (uShortSleeve > 0.5 && abs(vBindPos.x) > uSleeveCutoffX) {
          roughnessFactor = 0.56;
        }`
      );
  };
  material.customProgramCacheKey = () => 'x3m_coat_v3';
  return { material, uniforms };
}

interface PantsShaderUniforms {
  uSkinColor: { value: THREE.Color };
  uSockColor: { value: THREE.Color };
  uIsShorts: { value: number };
  uIsCargo: { value: number };
  uMinY: { value: number };
  uMaxY: { value: number };
}

function buildPantsMaterial(bbox: THREE.Box3): {
  material: THREE.MeshStandardMaterial;
  uniforms: PantsShaderUniforms;
} {
  const uniforms: PantsShaderUniforms = {
    uSkinColor: { value: new THREE.Color('#734328') },
    uSockColor: { value: new THREE.Color('#F3F4F6') },
    uIsShorts: { value: 1.0 },
    uIsCargo: { value: 0.0 },
    uMinY: { value: bbox.min.y },
    uMaxY: { value: bbox.max.y }
  };

  const material = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.78,
    metalness: 0.04
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vBindPos;
        uniform float uIsShorts;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vBindPos = position;
        // Shrink calf thickness smoothly below knee when shorts are active
        if (uIsShorts > 0.5) {
          float legMask = 1.0 - smoothstep(50.0, 54.5, position.y);
          vec2 legCenter = position.x > 0.0 ? vec2(14.29, -2.33) : vec2(-14.40, -2.44);
          float lScale = mix(1.0, 0.74, legMask);
          transformed.x = legCenter.x + (transformed.x - legCenter.x) * lScale;
          transformed.z = legCenter.y + (transformed.z - legCenter.y) * lScale;
        }`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vBindPos;
        uniform vec3 uSkinColor;
        uniform vec3 uSockColor;
        uniform float uIsShorts;
        uniform float uIsCargo;
        uniform float uMinY;
        uniform float uMaxY;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float pSpan = max(uMaxY - uMinY, 0.001);
        float pNorm = (vBindPos.y - uMinY) / pSpan;

        if (uIsShorts > 0.5) {
          float kneeCut = 0.50;
          float sockTop = 0.16;
          if (pNorm < sockTop) {
            diffuseColor.rgb = uSockColor;
            if (pNorm > sockTop - 0.025) diffuseColor.rgb *= 0.88;
          } else if (pNorm < kneeCut) {
            diffuseColor.rgb = uSkinColor;
          } else if (pNorm < kneeCut + 0.028) {
            diffuseColor.rgb *= 0.78;
          } else if (uIsCargo > 0.5 && pNorm > 0.56 && pNorm < 0.72 && abs(vBindPos.x) > 10.6) {
            diffuseColor.rgb *= 0.86;
          }
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float pNormR = (vBindPos.y - uMinY) / max(uMaxY - uMinY, 0.001);
        if (uIsShorts > 0.5 && pNormR >= 0.16 && pNormR < 0.50) {
          roughnessFactor = 0.56;
        }`
      );
  };
  material.customProgramCacheKey = () => 'x3m_pants_v3';
  return { material, uniforms };
}

interface ShoeShaderUniforms {
  uUpperColor: { value: THREE.Color };
  uSoleColor: { value: THREE.Color };
  uAccentColor: { value: THREE.Color };
  uShoeStyle: { value: number };
  uMinY: { value: number };
  uMaxY: { value: number };
  uMinZ: { value: number };
  uMaxZ: { value: number };
}

function buildShoeMaterial(bbox: THREE.Box3): {
  material: THREE.MeshStandardMaterial;
  uniforms: ShoeShaderUniforms;
} {
  const uniforms: ShoeShaderUniforms = {
    uUpperColor: { value: new THREE.Color('#F3F4F6') },
    uSoleColor: { value: new THREE.Color('#FFFFFF') },
    uAccentColor: { value: new THREE.Color('#D32F2F') },
    uShoeStyle: { value: 0.0 },
    uMinY: { value: bbox.min.y },
    uMaxY: { value: bbox.max.y },
    uMinZ: { value: bbox.min.z },
    uMaxZ: { value: bbox.max.z }
  };

  const material = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.45,
    metalness: 0.08
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBindPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindPos = position;');

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vBindPos;
        uniform vec3 uUpperColor;
        uniform vec3 uSoleColor;
        uniform vec3 uAccentColor;
        uniform float uShoeStyle;
        uniform float uMinY;
        uniform float uMaxY;
        uniform float uMinZ;
        uniform float uMaxZ;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float sY = (vBindPos.y - uMinY) / max(uMaxY - uMinY, 0.001);
        float sZ = (vBindPos.z - uMinZ) / max(uMaxZ - uMinZ, 0.001);

        diffuseColor.rgb = uUpperColor;

        float soleH = (uShoeStyle > 1.5 && uShoeStyle < 2.5) ? 0.22 : 0.34;
        if (sY < soleH) {
          diffuseColor.rgb = uSoleColor;
          if (sY < 0.08) diffuseColor.rgb *= 0.85;
        } else if (sY < soleH + 0.06) {
          diffuseColor.rgb = uAccentColor;
        } else if (sZ > 0.44 && sZ < 0.78 && sY > 0.56) {
          if (uShoeStyle > 1.5 && uShoeStyle < 2.5) {
            if (sZ > 0.55 && sZ < 0.66) diffuseColor.rgb = vec3(0.95, 0.72, 0.18);
          } else {
            float laceStripe = step(0.45, fract(sZ * 18.0));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.97, 0.97, 0.98), laceStripe * 0.85);
          }
        } else if (sZ < 0.24 && sY > 0.52) {
          diffuseColor.rgb = uAccentColor;
        }`
      );
  };
  material.customProgramCacheKey = () => 'x3m_shoe_v2';
  return { material, uniforms };
}

function HairSculpture3D({
  hairstyle,
  headHeight,
  hasHeadwear
}: {
  hairstyle: HairstyleValue;
  headHeight: number;
  hasHeadwear: boolean;
}) {
  if (hairstyle === 'clean_shave' || hairstyle === 'low_cut' || hairstyle === 'waves_360') {
    return null;
  }

  const s = headHeight / 0.22;
  const hairMat = <meshStandardMaterial color="#181310" roughness={0.86} />;
  const hairGloss = <meshStandardMaterial color="#1A1411" roughness={0.42} metalness={0.14} />;

  return (
    <group scale={[s, s, s]} position={[0, 0.085, -0.008]}>
      <mesh position={[0, 0.025, -0.008]} castShadow>
        <sphereGeometry args={[0.108, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
        {hairMat}
      </mesh>

      {hairstyle === 'short_afro' && !hasHeadwear && (
        <mesh position={[0, 0.068, -0.01]} castShadow>
          <sphereGeometry args={[0.125, 24, 24]} />
          {hairMat}
        </mesh>
      )}

      {hairstyle === 'twists' && !hasHeadwear && (
        <group position={[0, 0.092, 0]}>
          {[
            [0, 0.02, 0],
            [-0.048, 0.012, 0.038],
            [0.048, 0.012, 0.038],
            [-0.052, 0.008, -0.032],
            [0.052, 0.008, -0.032],
            [0, 0.014, 0.058],
            [0, 0.014, -0.058],
            [-0.08, -0.01, 0.006],
            [0.08, -0.01, 0.006]
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} rotation={[x * 2.2, 0, -z * 2.2]} castShadow>
              <capsuleGeometry args={[0.02, 0.052, 6, 10]} />
              {hairMat}
            </mesh>
          ))}
        </group>
      )}

      {hairstyle === 'locs' && (
        <group>
          {[-0.09, -0.06, -0.03, 0, 0.03, 0.06, 0.09].map((x, i) => (
            <mesh
              key={i}
              position={[x, -0.015, -0.085 - (i % 2) * 0.015]}
              rotation={[0.22, 0, x * 1.4]}
              castShadow
            >
              <capsuleGeometry args={[0.016, 0.17, 6, 10]} />
              {hairMat}
            </mesh>
          ))}
          {[-0.098, 0.098].map((x, i) => (
            <mesh key={`s-${i}`} position={[x, -0.018, 0.015]} rotation={[0.06, 0, x * 1.1]} castShadow>
              <capsuleGeometry args={[0.015, 0.14, 6, 10]} />
              {hairMat}
            </mesh>
          ))}
        </group>
      )}

      {hairstyle === 'cornrows' && (
        <group>
          {[-0.068, -0.034, 0, 0.034, 0.068].map((x, i) => (
            <mesh key={i} position={[x, 0.075, -0.008]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <capsuleGeometry args={[0.014, 0.16, 6, 10]} />
              {hairMat}
            </mesh>
          ))}
          {[-0.042, 0, 0.042].map((x, i) => (
            <mesh key={`b-${i}`} position={[x, -0.032, -0.108]} rotation={[0.16, 0, 0]} castShadow>
              <capsuleGeometry args={[0.012, 0.15, 6, 10]} />
              {hairMat}
            </mesh>
          ))}
        </group>
      )}

      {hairstyle === 'box_braids' && (
        <group>
          {[-0.098, -0.072, -0.045, -0.015, 0.015, 0.045, 0.072, 0.098].map((x, i) => (
            <mesh
              key={i}
              position={[x, -0.075, -0.07 - (i % 2) * 0.018]}
              rotation={[0.09, 0, x * 0.9]}
              castShadow
            >
              <capsuleGeometry args={[0.013, 0.28, 6, 10]} />
              {hairMat}
            </mesh>
          ))}
          {[-0.106, 0.106].map((x, i) => (
            <mesh key={`f-${i}`} position={[x, -0.055, 0.028]} rotation={[0.04, 0, x * 0.5]} castShadow>
              <capsuleGeometry args={[0.013, 0.24, 6, 10]} />
              {hairMat}
            </mesh>
          ))}
        </group>
      )}

      {hairstyle === 'afro_puff' && !hasHeadwear && (
        <group>
          <mesh position={[0, 0.16, -0.032]} castShadow>
            <sphereGeometry args={[0.098, 24, 24]} />
            {hairMat}
          </mesh>
          <mesh position={[0, 0.098, -0.028]} rotation={[0.25, 0, 0]}>
            <torusGeometry args={[0.048, 0.009, 10, 22]} />
            <meshStandardMaterial color="#F9A825" roughness={0.3} metalness={0.6} />
          </mesh>
        </group>
      )}

      {hairstyle === 'bantu_knots' && !hasHeadwear && (
        <group>
          {[
            [-0.06, 0.128, 0.03],
            [0.06, 0.128, 0.03],
            [0, 0.145, -0.01],
            [-0.068, 0.108, -0.055],
            [0.068, 0.108, -0.055]
          ].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <sphereGeometry args={[0.038, 16, 16]} />
              {hairMat}
            </mesh>
          ))}
        </group>
      )}

      {hairstyle === 'packing_gel' && !hasHeadwear && (
        <group>
          <mesh position={[0, 0.135, -0.042]} castShadow>
            <sphereGeometry args={[0.058, 20, 20]} />
            {hairGloss}
          </mesh>
          <mesh position={[0, 0.098, -0.036]} rotation={[0.2, 0, 0]}>
            <torusGeometry args={[0.044, 0.008, 10, 22]} />
            <meshStandardMaterial color="#D32F2F" roughness={0.35} />
          </mesh>
        </group>
      )}

      {hairstyle === 'ponytail' && (
        <group>
          {!hasHeadwear && (
            <mesh position={[0, 0.115, -0.088]} rotation={[0.55, 0, 0]} castShadow>
              <capsuleGeometry args={[0.036, 0.17, 8, 14]} />
              {hairGloss}
            </mesh>
          )}
          <mesh position={[0, 0.005, -0.13]} rotation={[0.2, 0, 0]} castShadow>
            <capsuleGeometry args={[0.032, 0.24, 8, 14]} />
            {hairGloss}
          </mesh>
        </group>
      )}

      {hairstyle === 'bob_wig' && (
        <group>
          <mesh position={[0, -0.015, -0.018]} castShadow>
            <cylinderGeometry
              args={[0.116, 0.132, 0.2, 24, 1, false, Math.PI * 0.24, Math.PI * 1.52]}
            />
            {hairGloss}
          </mesh>
          {!hasHeadwear && (
            <mesh position={[0, 0.055, 0.005]} castShadow>
              <sphereGeometry args={[0.114, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
              {hairGloss}
            </mesh>
          )}
        </group>
      )}
    </group>
  );
}

function Headwear3D({
  headwear,
  headHeight,
  primaryHex,
  secondaryHex
}: {
  headwear: HeadwearValue;
  headHeight: number;
  primaryHex: string;
  secondaryHex: string;
}) {
  if (headwear === 'none') return null;
  const s = headHeight / 0.22;

  return (
    <group scale={[s, s, s]} position={[0, 0.135, 0]}>
      {headwear === 'baseball_cap' && (
        <group rotation={[-0.08, 0, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.118, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
            <meshStandardMaterial color={primaryHex} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.005, 0.095]} rotation={[0.12, 0, 0]} castShadow>
            <cylinderGeometry
              args={[0.105, 0.112, 0.012, 24, 1, false, -Math.PI * 0.4, Math.PI * 0.8]}
            />
            <meshStandardMaterial color={secondaryHex} roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.118, 0]}>
            <sphereGeometry args={[0.013, 12, 12]} />
            <meshStandardMaterial color={secondaryHex} roughness={0.4} />
          </mesh>
        </group>
      )}

      {headwear === 'bucket_hat' && (
        <group position={[0, 0.025, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.1, 0.114, 0.092, 28]} />
            <meshStandardMaterial color={primaryHex} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.04, 0]} castShadow>
            <cylinderGeometry args={[0.114, 0.168, 0.038, 28, 1, true]} />
            <meshStandardMaterial color={primaryHex} roughness={0.72} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <cylinderGeometry args={[0.112, 0.115, 0.018, 28]} />
            <meshStandardMaterial color={secondaryHex} roughness={0.5} />
          </mesh>
        </group>
      )}

      {headwear === 'beanie' && (
        <group position={[0, 0.012, -0.008]} rotation={[-0.12, 0, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.118, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color={primaryHex} roughness={0.92} />
          </mesh>
          <mesh position={[0, 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.114, 0.018, 10, 28]} />
            <meshStandardMaterial color={secondaryHex} roughness={0.9} />
          </mesh>
        </group>
      )}

      {headwear === 'beret' && (
        <group position={[0.018, 0.058, -0.01]} rotation={[0.12, 0, -0.22]}>
          <mesh scale={[1.15, 0.44, 1.15]} castShadow>
            <sphereGeometry args={[0.122, 26, 18]} />
            <meshStandardMaterial color={primaryHex} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.056, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.025, 8]} />
            <meshStandardMaterial color={secondaryHex} roughness={0.7} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function createGlassesFrameShape(
  outerW: number,
  outerH: number,
  rTop: number,
  rBot: number,
  catEyeLift: number
): THREE.Shape {
  const hw = outerW * 0.5;
  const hh = outerH * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw + rBot, -hh);
  s.lineTo(hw - rBot, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + rBot);
  s.lineTo(hw + catEyeLift * 0.35, hh - rTop);
  s.quadraticCurveTo(hw + catEyeLift * 0.5, hh + catEyeLift, hw - rTop, hh + catEyeLift * 0.8);
  s.lineTo(-hw + rTop, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - rTop);
  s.lineTo(-hw, -hh + rBot);
  s.quadraticCurveTo(-hw, -hh, -hw + rBot, -hh);
  return s;
}

/**
 * Precision-engineered gender-adapted 3D designer eyewear sculpted with continuous
 * beveled extruded rims, tinted lenses, arched nose bridge, silicone nose pads,
 * and contoured CatmullRom temple arms curving cleanly over the ears.
 */
function DesignerGlasses3D({ gender }: { gender: GenderPresentationValue }) {
  const isFemale = gender === 'female';

  const geometries = useMemo(() => {
    const outerW = isFemale ? 0.045 : 0.044;
    const outerH = isFemale ? 0.031 : 0.0295;
    const rim = 0.0036;
    const lift = isFemale ? 0.0042 : 0.0012;

    const buildRimAndLens = (mirrorSign: 1 | -1) => {
      // Build shape then mirror X for left vs right eye symmetrically
      const outer = createGlassesFrameShape(outerW, outerH, 0.0085, 0.011, lift);
      const inner = createGlassesFrameShape(
        outerW - rim * 2,
        outerH - rim * 2,
        0.006,
        0.008,
        lift * 0.72
      );
      if (mirrorSign === -1) {
        const flipPts = (pts: THREE.Vector2[]) =>
          pts.map((p) => new THREE.Vector2(-p.x, p.y)).reverse();
        const outerMir = new THREE.Shape(flipPts(outer.getPoints(18)));
        const innerMir = new THREE.Path(flipPts(inner.getPoints(18)));
        outerMir.holes.push(innerMir);
        const rimGeo = new THREE.ExtrudeGeometry(outerMir, {
          depth: 0.0034,
          bevelEnabled: true,
          bevelThickness: 0.0007,
          bevelSize: 0.0005,
          bevelSegments: 2,
          curveSegments: 16
        });
        rimGeo.translate(0, 0, -0.0017);
        const lensShape = new THREE.Shape(innerMir.getPoints(18));
        const lensGeo = new THREE.ShapeGeometry(lensShape, 16);
        return { rimGeo, lensGeo };
      }

      outer.holes.push(inner);
      const rimGeo = new THREE.ExtrudeGeometry(outer, {
        depth: 0.0034,
        bevelEnabled: true,
        bevelThickness: 0.0007,
        bevelSize: 0.0005,
        bevelSegments: 2,
        curveSegments: 16
      });
      rimGeo.translate(0, 0, -0.0017);
      const lensShape = new THREE.Shape(inner.getPoints(18));
      const lensGeo = new THREE.ShapeGeometry(lensShape, 16);
      return { rimGeo, lensGeo };
    };

    const leftEye = buildRimAndLens(-1);
    const rightEye = buildRimAndLens(1);

    const bridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.011, 0.095, 0.1355),
      new THREE.Vector3(0, 0.0975, 0.1375),
      new THREE.Vector3(0.011, 0.095, 0.1355)
    ]);
    const bridgeGeo = new THREE.TubeGeometry(bridgeCurve, 12, 0.0016, 8, false);

    const makeTempleGeo = (side: 1 | -1) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.054, 0.096, 0.132),
        new THREE.Vector3(side * 0.074, 0.0965, 0.095),
        new THREE.Vector3(side * 0.0808, 0.097, 0.052),
        new THREE.Vector3(side * 0.0792, 0.098, 0.023),
        new THREE.Vector3(side * 0.0772, 0.076, 0.004)
      ]);
      return new THREE.TubeGeometry(curve, 20, 0.00155, 8, false);
    };

    const leftTempleGeo = makeTempleGeo(-1);
    const rightTempleGeo = makeTempleGeo(1);

    return {
      leftRimGeo: leftEye.rimGeo,
      leftLensGeo: leftEye.lensGeo,
      rightRimGeo: rightEye.rimGeo,
      rightLensGeo: rightEye.lensGeo,
      bridgeGeo,
      leftTempleGeo,
      rightTempleGeo
    };
  }, [isFemale]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
    };
  }, [geometries]);

  const frameColor = isFemale ? '#1E1414' : '#15171C';
  const accentColor = isFemale ? '#F5B942' : '#D4AF37';

  return (
    <group>
      {/* Left Frame & Lens */}
      <group position={[-0.0315, 0.091, 0.1345]} rotation={[0, -0.09, 0]}>
        <mesh geometry={geometries.leftRimGeo}>
          <meshStandardMaterial
            color={frameColor}
            roughness={isFemale ? 0.16 : 0.24}
            metalness={0.55}
          />
        </mesh>
        <mesh geometry={geometries.leftLensGeo} position={[0, 0, -0.0005]}>
          <meshPhysicalMaterial
            color={isFemale ? '#312E42' : '#1E293B'}
            transparent
            opacity={0.26}
            depthWrite={false}
            roughness={0.04}
            metalness={0.1}
            clearcoat={1}
            clearcoatRoughness={0.05}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Hinge accent pin */}
        <mesh position={[-0.0205, 0.005, 0.002]}>
          <boxGeometry args={[0.0032, 0.0022, 0.0012]} />
          <meshStandardMaterial color={accentColor} roughness={0.2} metalness={0.92} />
        </mesh>
      </group>

      {/* Right Frame & Lens */}
      <group position={[0.0315, 0.091, 0.1345]} rotation={[0, 0.09, 0]}>
        <mesh geometry={geometries.rightRimGeo}>
          <meshStandardMaterial
            color={frameColor}
            roughness={isFemale ? 0.16 : 0.24}
            metalness={0.55}
          />
        </mesh>
        <mesh geometry={geometries.rightLensGeo} position={[0, 0, -0.0005]}>
          <meshPhysicalMaterial
            color={isFemale ? '#312E42' : '#1E293B'}
            transparent
            opacity={0.26}
            depthWrite={false}
            roughness={0.04}
            metalness={0.1}
            clearcoat={1}
            clearcoatRoughness={0.05}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Hinge accent pin */}
        <mesh position={[0.0205, 0.005, 0.002]}>
          <boxGeometry args={[0.0032, 0.0022, 0.0012]} />
          <meshStandardMaterial color={accentColor} roughness={0.2} metalness={0.92} />
        </mesh>
      </group>

      {/* Arched Metallic Nose Bridge */}
      <mesh geometry={geometries.bridgeGeo}>
        <meshStandardMaterial color={accentColor} roughness={0.18} metalness={0.92} />
      </mesh>

      {/* Subtle Nose Pads */}
      {[-1, 1].map((side) => (
        <mesh key={`pad-${side}`} position={[side * 0.01, 0.087, 0.128]}>
          <sphereGeometry args={[0.0018, 8, 8]} />
          <meshStandardMaterial color="#E2E8F0" transparent opacity={0.65} roughness={0.2} />
        </mesh>
      ))}

      {/* Contoured Temple Arms curving cleanly over the ears */}
      <mesh geometry={geometries.leftTempleGeo}>
        <meshStandardMaterial
          color={isFemale ? accentColor : frameColor}
          roughness={isFemale ? 0.2 : 0.26}
          metalness={isFemale ? 0.9 : 0.55}
        />
      </mesh>
      <mesh geometry={geometries.rightTempleGeo}>
        <meshStandardMaterial
          color={isFemale ? accentColor : frameColor}
          roughness={isFemale ? 0.2 : 0.26}
          metalness={isFemale ? 0.9 : 0.55}
        />
      </mesh>
    </group>
  );
}

/**
 * Precision-anchored earrings locked to measured earlobes (`[±0.0775, 0.0438, 0.0297]`):
 * - Female: 18k gold stud clasp + huggie hoop + gem drop hanging flush along jaw plane
 * - Male: brushed platinum bezel housing + faceted diamond stud
 */
function Earrings3D({ gender }: { gender: GenderPresentationValue }) {
  const isFemale = gender === 'female';
  const sides: Array<1 | -1> = [-1, 1];

  return (
    <group>
      {sides.map((side) =>
        isFemale ? (
          <group key={side}>
            {/* Clasp post flush on earlobe */}
            <mesh position={[side * 0.0775, 0.0445, 0.03]} castShadow>
              <sphereGeometry args={[0.0028, 12, 12]} />
              <meshStandardMaterial color="#F5C142" roughness={0.14} metalness={0.96} />
            </mesh>
            {/* 18k Gold Huggie Hoop parallel to jawline */}
            <mesh
              position={[side * 0.0785, 0.0345, 0.0305]}
              rotation={[0, Math.PI / 2, side * 0.12]}
              castShadow
            >
              <torusGeometry args={[0.0115, 0.0021, 16, 32]} />
              <meshStandardMaterial color="#F5C142" roughness={0.14} metalness={0.96} />
            </mesh>
            {/* Lower pearl/gold drop bead */}
            <mesh position={[side * 0.0795, 0.023, 0.0305]} castShadow>
              <sphereGeometry args={[0.0024, 12, 12]} />
              <meshStandardMaterial color="#FFFBEB" roughness={0.15} metalness={0.35} />
            </mesh>
          </group>
        ) : (
          <group key={side}>
            {/* Brushed platinum bezel housing */}
            <mesh
              position={[side * 0.078, 0.0442, 0.03]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry args={[0.0046, 0.0046, 0.0022, 16]} />
              <meshStandardMaterial color="#E2E8F0" roughness={0.22} metalness={0.94} />
            </mesh>
            {/* Faceted diamond crystal seated in bezel */}
            <mesh position={[side * 0.0795, 0.0442, 0.03]} castShadow>
              <octahedronGeometry args={[0.0042, 0]} />
              <meshPhysicalMaterial
                color="#F8FAFC"
                clearcoat={1}
                roughness={0.04}
                metalness={0.25}
                emissive="#E2E8F0"
                emissiveIntensity={0.28}
              />
            </mesh>
          </group>
        )
      )}
    </group>
  );
}

/**
 * Smooth camera auto-focus rig (lerps briefly on focus change, stops immediately when user drags).
 */
function CameraRig({
  controlsRef,
  cameraFocus,
  heightScale
}: {
  controlsRef: React.MutableRefObject<any>;
  cameraFocus: StudioCameraFocus;
  heightScale: number;
}) {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(0, 1.15, 3.05));
  const desiredTarget = useRef(new THREE.Vector3(0, 0.92, 0));
  const isLerping = useRef(false);

  useEffect(() => {
    if (cameraFocus === 'face') {
      desiredTarget.current.set(0, 1.56 * heightScale, 0.06);
      desiredPos.current.set(0, 1.58 * heightScale, 1.05);
    } else if (cameraFocus === 'head') {
      desiredTarget.current.set(0, 1.48 * heightScale, 0);
      desiredPos.current.set(0, 1.54 * heightScale, 1.45);
    } else {
      desiredTarget.current.set(0, 0.92 * heightScale, 0);
      desiredPos.current.set(0, 1.15 * heightScale, 3.05);
    }
    isLerping.current = true;
  }, [cameraFocus, heightScale]);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const stopLerp = () => {
      isLerping.current = false;
    };
    controls.addEventListener('start', stopLerp);
    return () => {
      controls.removeEventListener('start', stopLerp);
    };
  }, [controlsRef]);

  useFrame((_, delta) => {
    if (!isLerping.current || !controlsRef.current) return;
    const step = Math.min(1, delta * 6.5);
    camera.position.lerp(desiredPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.01 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.01
    ) {
      isLerping.current = false;
    }
  });

  return null;
}

function FBXPlayerRig({
  model,
  clips,
  activeAnim,
  gender,
  skinHex,
  build,
  height,
  face,
  hairstyle,
  topKey,
  bottomKey,
  shoeKey,
  headwear,
  primaryHex,
  secondaryHex,
  fabric,
  accessories,
  onToggleAnim
}: {
  model: THREE.Group;
  clips: Record<string, THREE.AnimationClip>;
  activeAnim: FBXStudioAnim;
  gender: GenderPresentationValue;
  skinHex: string;
  build: BuildValue;
  height: number;
  face: FaceSliders;
  hairstyle: HairstyleValue;
  topKey: TopKeyValue;
  bottomKey: BottomKeyValue;
  shoeKey: ShoeKeyValue;
  headwear: HeadwearValue;
  primaryHex: string;
  secondaryHex: string;
  fabric: FabricValue;
  accessories: AccessoryValue[];
  onToggleAnim: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);

  const headBoneRef = useRef<THREE.Object3D | null>(null);
  const headAnchorRef = useRef<THREE.Group>(null);
  const [headHeight, setHeadHeight] = useState(0.22);
  const [rigReady, setRigReady] = useState(0);

  const meshesRef = useRef<{
    body?: THREE.Mesh;
    shirt?: THREE.Mesh;
    coat?: THREE.Mesh;
    pants?: THREE.Mesh;
    shoe?: THREE.Mesh;
    hair?: THREE.Mesh;
    bodyUniforms?: BodyShaderUniforms;
    coatUniforms?: CoatShaderUniforms;
    pantsUniforms?: PantsShaderUniforms;
    shoeUniforms?: ShoeShaderUniforms;
  }>({});

  const worldPos = useRef(new THREE.Vector3());
  const worldQuat = useRef(new THREE.Quaternion());
  const invRootMatrix = useRef(new THREE.Matrix4());
  const localPos = useRef(new THREE.Vector3());

  const topTexture = useMemo(
    () => createTopTexture(primaryHex, secondaryHex, fabric),
    [primaryHex, secondaryHex, fabric]
  );
  const bottomTexture = useMemo(() => createBottomTexture(bottomKey), [bottomKey]);

  useEffect(() => () => topTexture?.dispose(), [topTexture]);
  useEffect(() => () => bottomTexture?.dispose(), [bottomTexture]);

  // 1. Setup PBR shader-driven materials across all meshes & locate Mixamo Head node
  useEffect(() => {
    const mRefs: typeof meshesRef.current = {};

    model.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.geometry.computeBoundingBox();
        const bbox = mesh.geometry.boundingBox ?? new THREE.Box3();
        const n = (mesh.name || '').toLowerCase();

        if (n.includes('body')) {
          tagBodyEyeballAttribute(mesh.geometry);
          const orig = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as
            | THREE.MeshPhongMaterial
            | THREE.MeshStandardMaterial;
          const { material, uniforms } = buildBodyMaterial(orig);
          mesh.material = material;
          mRefs.body = mesh;
          mRefs.bodyUniforms = uniforms;
        } else if (n.includes('eyelash')) {
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((mat) => {
            const stdMat = mat as THREE.MeshStandardMaterial;
            fixGlbTextureFlip(stdMat.map);
            mat.transparent = true;
            mat.depthWrite = false;
            mat.alphaTest = 0.2;
            mat.needsUpdate = true;
          });
        } else if (n.includes('coat')) {
          const { material, uniforms } = buildCoatMaterial(bbox);
          mesh.material = material;
          mRefs.coat = mesh;
          mRefs.coatUniforms = uniforms;
        } else if (n.includes('shirt')) {
          mesh.material = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.04 });
          mRefs.shirt = mesh;
        } else if (n.includes('pant')) {
          const { material, uniforms } = buildPantsMaterial(bbox);
          mesh.material = material;
          mRefs.pants = mesh;
          mRefs.pantsUniforms = uniforms;
        } else if (n.includes('shoe')) {
          const { material, uniforms } = buildShoeMaterial(bbox);
          mesh.material = material;
          mRefs.shoe = mesh;
          mRefs.shoeUniforms = uniforms;
        } else if (n.includes('hair')) {
          if (!mesh.userData.__x3mHairCloned) {
            mesh.material = Array.isArray(mesh.material)
              ? mesh.material.map((m) => m.clone())
              : mesh.material.clone();
            mesh.userData.__x3mHairCloned = true;
          }
          mRefs.hair = mesh;
        }
      }
    });

    model.updateMatrixWorld(true);
    const headBone = findRigNode(model, 'head');
    const headTop = findRigNode(model, 'headtop_end');
    headBoneRef.current = headBone;
    meshesRef.current = mRefs;

    if (headBone && headTop) {
      const p1 = new THREE.Vector3();
      const p2 = new THREE.Vector3();
      headBone.getWorldPosition(p1);
      headTop.getWorldPosition(p2);
      const rawDist = p1.distanceTo(p2);
      const dist = rawDist > 1.0 ? rawDist * 0.01 : rawDist;
      if (dist > 0.12 && dist < 0.42) setHeadHeight(dist);
    }

    const mixer = new THREE.AnimationMixer(model);
    mixerRef.current = mixer;
    actionsRef.current = {};
    activeActionRef.current = null;
    setRigReady((n) => n + 1);

    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      mixerRef.current = null;
    };
  }, [model]);

  // 2. Bind animation clips (upright natural Idle with hands by side, or Walking)
  useEffect(() => {
    const mixer = mixerRef.current;
    if (!mixer) return;

    Object.entries(clips).forEach(([id, clip]) => {
      if (!actionsRef.current[id]) {
        actionsRef.current[id] = mixer.clipAction(clip);
      }
    });

    const nextAction = actionsRef.current[activeAnim] || actionsRef.current['Idle'];
    if (!nextAction) return;

    const prevAction = activeActionRef.current;
    if (prevAction && prevAction !== nextAction) {
      prevAction.fadeOut(0.28);
      nextAction.reset();
      nextAction.enabled = true;
      nextAction.setEffectiveWeight(1);
      nextAction.fadeIn(0.28).play();
    } else if (!prevAction) {
      // Snap synchronously into natural Idle on first frame (prevents T-pose / hair-at-feet glitch)
      nextAction.reset();
      nextAction.enabled = true;
      nextAction.setEffectiveWeight(1);
      nextAction.play();
      mixer.update(0.05);
      model.updateMatrixWorld(true);
      if (groupRef.current && headBoneRef.current && headAnchorRef.current) {
        groupRef.current.updateWorldMatrix(true, false);
        headBoneRef.current.updateWorldMatrix(true, false);
        invRootMatrix.current.copy(groupRef.current.matrixWorld).invert();
        headBoneRef.current.getWorldPosition(worldPos.current);
        headBoneRef.current.getWorldQuaternion(worldQuat.current);
        localPos.current.copy(worldPos.current).applyMatrix4(invRootMatrix.current);
        headAnchorRef.current.position.copy(localPos.current);
        headAnchorRef.current.quaternion.copy(worldQuat.current);
      }
    }
    activeActionRef.current = nextAction;
  }, [clips, activeAnim, model, rigReady]);

  // 3. Apply LIVE shader uniforms for Skin Tone, Face Sliders, Tops, Shorts, Shoes, and Hair
  useEffect(() => {
    const {
      body,
      shirt,
      coat,
      pants,
      shoe,
      hair,
      bodyUniforms,
      coatUniforms,
      pantsUniforms,
      shoeUniforms
    } = meshesRef.current;

    // Skin Tone + Facial Sliders + Scalp Hair Mode on Ch41_Body
    if (body && bodyUniforms) {
      bodyUniforms.uSkinColor.value.set(skinHex);
      bodyUniforms.uHairMode.value =
        hairstyle === 'clean_shave'
          ? 0.0
          : headwear !== 'none'
            ? 3.0
            : hairstyle === 'low_cut'
              ? 1.0
              : hairstyle === 'waves_360'
                ? 2.0
                : 3.0;
      bodyUniforms.uJaw.value = (face.jaw - 50) / 50;
      bodyUniforms.uCheeks.value = (face.cheeks - 50) / 50;
      bodyUniforms.uNose.value = (face.noseWidth - 50) / 50;
      bodyUniforms.uLips.value = (face.lips - 50) / 50;
      bodyUniforms.uEyes.value = (face.eyeSize - 50) / 50;
      bodyUniforms.uChin.value = (face.chin - 50) / 50;
    }

    // Tops on Ch41_Coat
    if (coat && coatUniforms) {
      coat.visible = true;
      const mat = coat.material as THREE.MeshStandardMaterial;
      mat.map = topTexture;
      mat.color.set('#FFFFFF');
      mat.roughness = topKey === 'button_down' ? 0.52 : topKey === 'studio_polo' ? 0.65 : 0.74;
      coatUniforms.uSkinColor.value.set(skinHex);
      coatUniforms.uAccentColor.value.set(secondaryHex);
      coatUniforms.uShortSleeve.value =
        topKey === 'plain_tee' || topKey === 'studio_polo' ? 1.0 : 0.0;
      coatUniforms.uTopStyle.value =
        topKey === 'plain_tee'
          ? 0.0
          : topKey === 'studio_polo'
            ? 1.0
            : topKey === 'long_sleeve'
              ? 2.0
              : 3.0;
      mat.needsUpdate = true;
    }

    // Inner Ch41_Shirt strip
    if (shirt) {
      shirt.visible = true;
      const mat = shirt.material as THREE.MeshStandardMaterial;
      mat.map = topTexture;
      mat.color.set('#FFFFFF');
      mat.needsUpdate = true;
    }

    // Shorts / Trousers on Ch41_Pants
    if (pants && pantsUniforms) {
      const mat = pants.material as THREE.MeshStandardMaterial;
      const isShorts = bottomKey === 'tailored_shorts' || bottomKey === 'cargo_shorts';
      mat.map = bottomTexture;
      mat.color.set('#FFFFFF');
      mat.roughness = bottomKey === 'lagos_denim' ? 0.86 : 0.72;
      pantsUniforms.uSkinColor.value.set(skinHex);
      pantsUniforms.uIsShorts.value = isShorts ? 1.0 : 0.0;
      pantsUniforms.uIsCargo.value = bottomKey === 'cargo_shorts' ? 1.0 : 0.0;
      mat.needsUpdate = true;
    }

    // Multi-Part Shoes on Ch41_Shoe
    if (shoe && shoeUniforms) {
      const mat = shoe.material as THREE.MeshStandardMaterial;
      const styleIdx =
        shoeKey === 'white_kicks'
          ? 0.0
          : shoeKey === 'x3m_runners'
            ? 1.0
            : shoeKey === 'black_loafers'
              ? 2.0
              : shoeKey === 'amber_trainers'
                ? 3.0
                : 4.0;
      shoeUniforms.uShoeStyle.value = styleIdx;
      shoeUniforms.uUpperColor.value.set(getShoeHex(shoeKey));
      shoeUniforms.uSoleColor.value.set(
        shoeKey === 'black_loafers'
          ? '#111114'
          : shoeKey === 'tan_suede'
            ? '#F5EFE6'
            : '#FFFFFF'
      );
      shoeUniforms.uAccentColor.value.set(
        shoeKey === 'white_kicks'
          ? '#D32F2F'
          : shoeKey === 'x3m_runners'
            ? '#F9A825'
            : shoeKey === 'black_loafers'
              ? '#27272A'
              : shoeKey === 'amber_trainers'
                ? '#1F2937'
                : '#785A3E'
      );
      mat.roughness = shoeKey === 'black_loafers' ? 0.2 : 0.48;
      mat.metalness = shoeKey === 'black_loafers' ? 0.28 : 0.06;
      mat.needsUpdate = true;
    }

    // Hide legacy Ch41_Hair cards so shader-driven Clean Shave, Low Cut, 360 Waves, and sculpted styles render crisply
    if (hair) {
      hair.visible = false;
    }
  }, [
    rigReady,
    skinHex,
    face,
    topKey,
    bottomKey,
    shoeKey,
    hairstyle,
    headwear,
    topTexture,
    bottomTexture,
    secondaryHex
  ]);

  // 4. Advance Idle/Walking animation & sync Head anchor cleanly (clamped delta prevents decode-stall jumps)
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (mixerRef.current) {
      mixerRef.current.update(dt);
    }

    if (groupRef.current && headBoneRef.current && headAnchorRef.current) {
      groupRef.current.updateWorldMatrix(true, false);
      headBoneRef.current.updateWorldMatrix(true, false);
      invRootMatrix.current.copy(groupRef.current.matrixWorld).invert();
      headBoneRef.current.getWorldPosition(worldPos.current);
      headBoneRef.current.getWorldQuaternion(worldQuat.current);
      localPos.current.copy(worldPos.current).applyMatrix4(invRootMatrix.current);
      headAnchorRef.current.position.copy(localPos.current);
      headAnchorRef.current.quaternion.copy(worldQuat.current);
    }
  });

  const hasGlasses = accessories.includes('glasses');
  const hasEarrings = accessories.includes('earrings');
  const buildDims = BUILD_PROFILES[build] ?? BUILD_PROFILES.average;
  const heightScale = height / 100;

  return (
    <group
      ref={groupRef}
      position={[0, 0, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onToggleAnim();
      }}
    >
      {/* Real FBX player character scaled cleanly from y=0 pedestal floor */}
      <group scale={[0.01 * buildDims.sx, 0.01 * heightScale, 0.01 * buildDims.sz]}>
        <primitive object={model} />
      </group>

      {/* Head Anchor synced to mixamorig4:Head with safe initial head height (prevents frame-0 flash at feet) */}
      <group
        ref={headAnchorRef}
        position={[0, 1.48 * heightScale, 0]}
        scale={[buildDims.sx, heightScale, buildDims.sz]}
      >
        <HairSculpture3D
          hairstyle={hairstyle}
          headHeight={headHeight}
          hasHeadwear={headwear !== 'none'}
        />

        <Headwear3D
          headwear={headwear}
          headHeight={headHeight}
          primaryHex={primaryHex}
          secondaryHex={secondaryHex}
        />

        {hasGlasses && <DesignerGlasses3D gender={gender} />}

        {hasEarrings && <Earrings3D gender={gender} />}
      </group>
    </group>
  );
}

export function CharacterStudioFBX({
  displayName,
  gender,
  skinTone,
  build,
  height,
  face,
  hairstyle,
  topKey,
  bottomKey,
  shoeKey,
  headwear,
  outfitColor,
  secondColor,
  fabric,
  accessories,
  trackName,
  activeAnim,
  cameraFocus = 'full',
  onToggleAnim,
  onRandomize,
  onTagClick
}: CharacterStudioFBXProps) {
  const [model, setModel] = useState<THREE.Group | null>(null);
  const [clips, setClips] = useState<Record<string, THREE.AnimationClip>>({});
  const [loadLabel, setLoadLabel] = useState<string>('Streaming X3M 3D Character...');
  const [loadPercent, setLoadPercent] = useState<number>(6);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    let mounted = true;
    setLoadError(null);

    const onProgress = (pct: number, label: string) => {
      if (!mounted) return;
      setLoadPercent(pct);
      setLoadLabel(label);
    };
    progressListeners.add(onProgress);

    loadCharacterBundleOnce()
      .then((bundle) => {
        if (!mounted) return;
        setModel(bundle.model);
        setClips(bundle.clips);
        setLoadPercent(100);
      })
      .catch((err) => {
        if (!mounted) return;
        console.error('[CharacterStudioFBX] Failed to load 3D character:', err);
        setLoadError('Could not load player-character.glb. Tap Retry.');
      });

    return () => {
      mounted = false;
      progressListeners.delete(onProgress);
    };
  }, [retryCount]);

  const heightScale = height / 100;

  const handleResetCamera = () => {
    if (!controlsRef.current) return;
    controlsRef.current.target.set(0, 0.92 * heightScale, 0);
    controlsRef.current.object.position.set(0, 1.15 * heightScale, 3.05);
    controlsRef.current.update();
  };

  const handleRetry = () => {
    cachedBundlePromise = null;
    setLoadError(null);
    setLoadPercent(6);
    setRetryCount((n) => n + 1);
  };

  const skinHex = getSkinToneHex(skinTone);
  const { hex: primaryHex } = getOutfitColorSwatch(outfitColor);
  const { hex: secondaryHex } = getOutfitColorSwatch(secondColor);

  return (
    <div
      className="relative w-full h-[470px] lg:h-full lg:min-h-[580px] rounded-[24px] overflow-hidden border border-brand-white/12 flex flex-col justify-between select-none"
      style={{
        background:
          'radial-gradient(ellipse 85% 65% at 50% 30%, #2C1C1F 0%, #191B22 55%, #111318 100%)'
      }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 78%, rgba(249,168,37,0.18) 0%, rgba(211,47,47,0.14) 38%, transparent 70%)'
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-14 text-center font-display font-black text-[88px] tracking-tighter text-brand-white/[0.03] leading-none"
        aria-hidden="true"
      >
        X3M
      </div>

      {/* Top Overlay: Staff Pass Tag + Track Badge */}
      <div className="relative z-20 flex items-center justify-between gap-2 p-4">
        <button
          type="button"
          onClick={onTagClick}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-m3-full bg-brand-white/10 hover:bg-brand-white/18 backdrop-blur-md border border-brand-white/20 text-xs font-display font-bold text-brand-white transition-all cursor-pointer max-w-[65%]"
        >
          <span className="truncate">@{displayName.trim() || 'your_handle'}</span>
          <Pencil className="w-3 h-3 text-tertiary shrink-0" />
        </button>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-m3-full bg-primary/25 border border-primary/50 backdrop-blur-md text-[11px] font-display font-semibold text-brand-white">
          <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse" />
          <span className="truncate max-w-[120px]">{trackName || 'Level 1'}</span>
        </div>
      </div>

      {/* Loading / Retry Overlay */}
      {!model && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
          {loadError ? (
            <div className="space-y-3">
              <p className="text-xs font-body text-brand-white/85">{loadError}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="px-4 py-2 rounded-m3-full bg-brand-gradient-primary text-brand-white text-xs font-display font-bold shadow-elevation-2 cursor-pointer"
              >
                Retry Loading Character
              </button>
            </div>
          ) : (
            <div className="w-full max-w-[230px] space-y-2.5">
              <div className="w-10 h-10 mx-auto border-[3px] border-brand-white/20 border-t-tertiary rounded-full animate-spin" />
              <div className="text-xs font-display font-bold text-brand-white">{loadLabel}</div>
              <div className="w-full h-1.5 rounded-full bg-brand-white/15 overflow-hidden">
                <div
                  className="h-full bg-brand-gradient-primary transition-all duration-300"
                  style={{ width: `${loadPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Full-Height 3D Canvas */}
      <div className="absolute inset-0 z-0">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [0, 1.15, 3.05], fov: 42, near: 0.05, far: 500 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        >
          <ambientLight intensity={0.95} />
          <hemisphereLight intensity={0.75} color="#FFF8EE" groundColor="#1F2937" />
          <directionalLight position={[3, 6, 4]} intensity={1.55} castShadow />
          <pointLight position={[-2.5, 2.2, -1.5]} intensity={1.8} color="#D32F2F" />
          <pointLight position={[2.5, 1.8, -1.5]} intensity={1.5} color="#F9A825" />

          {model && (
            <FBXPlayerRig
              model={model}
              clips={clips}
              activeAnim={activeAnim}
              gender={gender}
              skinHex={skinHex}
              build={build}
              height={height}
              face={face}
              hairstyle={hairstyle}
              topKey={topKey}
              bottomKey={bottomKey}
              shoeKey={shoeKey}
              headwear={headwear}
              primaryHex={primaryHex}
              secondaryHex={secondaryHex}
              fabric={fabric}
              accessories={accessories}
              onToggleAnim={onToggleAnim}
            />
          )}

          {/* Sleek X3M Illuminated Turntable Pedestal */}
          <group position={[0, -0.02, 0]}>
            <mesh receiveShadow>
              <cylinderGeometry args={[0.78, 0.88, 0.06, 48]} />
              <meshStandardMaterial color="#1F242D" roughness={0.32} metalness={0.6} />
            </mesh>
            <mesh position={[0, 0.032, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.8, 0.012, 12, 64]} />
              <meshBasicMaterial color={primaryHex} />
            </mesh>
          </group>

          <ContactShadows
            frames={1}
            resolution={256}
            position={[0, 0.015, 0]}
            opacity={0.6}
            scale={3.0}
            blur={2.0}
            far={2.5}
          />

          <OrbitControls
            ref={controlsRef}
            enablePan={false}
            enableZoom={false}
            target={[0, 0.92, 0]}
            minPolarAngle={Math.PI * 0.34}
            maxPolarAngle={Math.PI * 0.54}
          />

          <CameraRig
            controlsRef={controlsRef}
            cameraFocus={cameraFocus}
            heightScale={heightScale}
          />
        </Canvas>
      </div>

      {/* Bottom Floating Studio Dock */}
      <div className="relative z-20 p-4 flex items-center justify-between gap-2">
        <span className="text-[11px] font-display font-medium text-brand-white/65">
          Drag 360° · Tap character
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            title="Toggle Idle / Walk"
            onClick={onToggleAnim}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-m3-full bg-brand-white/10 hover:bg-primary border border-brand-white/15 text-[11px] font-display font-bold text-brand-white transition-all cursor-pointer"
          >
            {activeAnim === 'Idle' ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
            <span>{activeAnim === 'Idle' ? 'Idle' : 'Walk'}</span>
          </button>

          <button
            type="button"
            title="Randomize Style"
            onClick={onRandomize}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-m3-full bg-tertiary/20 hover:bg-tertiary hover:text-brand-charcoal border border-tertiary/40 text-[11px] font-display font-bold text-tertiary transition-all cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            <span>Mix</span>
          </button>

          <button
            type="button"
            title="Reset Camera"
            onClick={handleResetCamera}
            className="p-1.5 rounded-m3-full bg-brand-white/10 hover:bg-brand-white/20 border border-brand-white/15 text-brand-white transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
