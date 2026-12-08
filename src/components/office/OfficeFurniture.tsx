'use client';

import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { createScreenTexture, createPosterTexture } from './officeTextures';

/**
 * Reusable, detailed stylised 3D furniture & environmental props for X3M Ideas Lagos Studio.
 * Designed for realistic human proportions (~1.72m character, 0.75m desk height, 0.46m seat height).
 */

export function PottedPlant({
  position,
  scale = 1,
  variant = 'fig'
}: {
  position: [number, number, number];
  scale?: number;
  variant?: 'fig' | 'monstera' | 'snake';
}) {
  const potColor = variant === 'fig' ? '#C26D4A' : variant === 'monstera' ? '#E5E0D8' : '#2C313C';
  return (
    <group position={position} scale={scale}>
      {/* Planter pot + rim */}
      <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.48, 16]} />
        <meshStandardMaterial color={potColor} roughness={0.78} metalness={0.04} />
      </mesh>
      <mesh position={[0, 0.46, 0]} castShadow>
        <cylinderGeometry args={[0.255, 0.24, 0.05, 16]} />
        <meshStandardMaterial color={potColor} roughness={0.72} metalness={0.05} />
      </mesh>
      {/* Soil */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.03, 14]} />
        <meshStandardMaterial color="#3B2B20" roughness={0.95} />
      </mesh>

      {variant === 'snake' ? (
        // Upright architectural snake plant blades
        [0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4].map((ang, i) => (
          <mesh
            key={i}
            position={[Math.cos(ang) * 0.07, 0.72 + (i % 3) * 0.08, Math.sin(ang) * 0.07]}
            rotation={[Math.sin(ang) * 0.14, ang, Math.cos(ang) * 0.12]}
            castShadow
          >
            <boxGeometry args={[0.06, 0.56 + (i % 2) * 0.14, 0.015]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#2E6F40' : '#3C8650'} roughness={0.55} />
          </mesh>
        ))
      ) : (
        <>
          {/* Woody stem */}
          <mesh position={[0, 0.82, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.035, 0.78, 8]} />
            <meshStandardMaterial color="#5A3E2B" roughness={0.9} />
          </mesh>
          {/* Layered stylised foliage canopy */}
          {[
            { pos: [0, 1.28, 0], r: 0.26, col: '#2D6A4F' },
            { pos: [0.18, 1.12, 0.12], r: 0.2, col: '#3B7A57' },
            { pos: [-0.17, 1.15, -0.1], r: 0.21, col: '#255C43' },
            { pos: [-0.12, 1.02, 0.18], r: 0.18, col: '#40916C' },
            { pos: [0.14, 1.04, -0.16], r: 0.19, col: '#347353' }
          ].map((leaf, i) => (
            <mesh
              key={i}
              position={leaf.pos as [number, number, number]}
              scale={[1.15, 0.78, 1.05]}
              castShadow
              receiveShadow
            >
              <dodecahedronGeometry args={[leaf.r, 1]} />
              <meshStandardMaterial color={leaf.col} roughness={0.62} metalness={0.02} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

export function ErgonomicChair({
  position,
  rotation = [0, 0, 0],
  accentHex = '#2B303A'
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  accentHex?: string;
}) {
  return (
    <group position={position} rotation={rotation}>
      {/* 5-star caster base */}
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15]} rotation={[0, -a, 0]}>
            <boxGeometry args={[0.3, 0.03, 0.035]} />
            <meshStandardMaterial color="#1F242D" roughness={0.35} metalness={0.75} />
          </mesh>
        );
      })}
      {/* Gas lift stem */}
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.028, 0.032, 0.38, 8]} />
        <meshStandardMaterial color="#272C36" roughness={0.3} metalness={0.8} />
      </mesh>
      {/* Upholstered seat cushion */}
      <mesh position={[0, 0.45, 0.01]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.075, 0.46]} />
        <meshStandardMaterial color={accentHex} roughness={0.85} />
      </mesh>
      {/* Curved mesh backrest */}
      <mesh position={[0, 0.74, -0.21]} rotation={[-0.1, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.45, 0.5, 0.05]} />
        <meshStandardMaterial color={accentHex} roughness={0.78} />
      </mesh>
      {/* Armrests */}
      {[-0.25, 0.25].map((sx, idx) => (
        <group key={idx}>
          <mesh position={[sx, 0.55, -0.02]}>
            <boxGeometry args={[0.035, 0.18, 0.04]} />
            <meshStandardMaterial color="#1F242D" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[sx, 0.64, 0.01]}>
            <boxGeometry args={[0.055, 0.028, 0.26]} />
            <meshStandardMaterial color="#111827" roughness={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function WorkstationDesk({
  position,
  rotation = [0, 0, 0],
  accentHex,
  screenTitle,
  screenVariant = 'deck',
  chairColor = '#252B36'
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  accentHex: string;
  screenTitle: string;
  screenVariant?: 'deck' | 'analytics' | 'moodboard';
  chairColor?: string;
}) {
  const screenTex = useMemo(
    () => createScreenTexture(screenTitle, accentHex, screenVariant),
    [screenTitle, accentHex, screenVariant]
  );
  useEffect(() => () => screenTex?.dispose(), [screenTex]);

  return (
    <group position={position} rotation={rotation}>
      {/* Warm oak desktop */}
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.52, 0.045, 0.78]} />
        <meshStandardMaterial color="#D8B388" roughness={0.58} metalness={0.04} />
      </mesh>

      {/* Matte charcoal A-frame steel legs */}
      {[-0.68, 0.68].map((lx, idx) => (
        <group key={idx} position={[lx, 0, 0]}>
          <mesh position={[0, 0.37, -0.32]} castShadow>
            <boxGeometry args={[0.045, 0.74, 0.045]} />
            <meshStandardMaterial color="#1E232D" roughness={0.42} metalness={0.68} />
          </mesh>
          <mesh position={[0, 0.37, 0.32]} castShadow>
            <boxGeometry args={[0.045, 0.74, 0.045]} />
            <meshStandardMaterial color="#1E232D" roughness={0.42} metalness={0.68} />
          </mesh>
          <mesh position={[0, 0.06, 0]} castShadow>
            <boxGeometry args={[0.04, 0.035, 0.68]} />
            <meshStandardMaterial color="#1E232D" roughness={0.42} metalness={0.68} />
          </mesh>
        </group>
      ))}

      {/* Felt desk mat with BU accent edge */}
      <mesh position={[0, 0.766, 0.08]} receiveShadow>
        <boxGeometry args={[0.78, 0.006, 0.34]} />
        <meshStandardMaterial color="#252A34" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.768, -0.095]}>
        <boxGeometry args={[0.78, 0.006, 0.015]} />
        <meshStandardMaterial color={accentHex} roughness={0.6} />
      </mesh>

      {/* Ultrawide Monitor + Aluminum Stand */}
      <mesh position={[0, 0.88, -0.22]}>
        <boxGeometry args={[0.06, 0.24, 0.025]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.28} metalness={0.85} />
      </mesh>
      <mesh position={[0, 0.77, -0.2]}>
        <boxGeometry args={[0.24, 0.014, 0.16]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.28} metalness={0.85} />
      </mesh>
      {/* Monitor body */}
      <mesh position={[0, 1.04, -0.2]} castShadow>
        <boxGeometry args={[0.72, 0.4, 0.026]} />
        <meshStandardMaterial color="#181C24" roughness={0.35} metalness={0.5} />
      </mesh>
      {/* Illuminated screen */}
      <mesh position={[0, 1.04, -0.185]}>
        <planeGeometry args={[0.68, 0.36]} />
        <meshStandardMaterial
          map={screenTex ?? undefined}
          emissive="#FFFFFF"
          emissiveMap={screenTex ?? undefined}
          emissiveIntensity={0.45}
          roughness={0.2}
        />
      </mesh>

      {/* Keyboard + Mouse */}
      <mesh position={[-0.04, 0.775, 0.09]}>
        <boxGeometry args={[0.36, 0.014, 0.12]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0.24, 0.775, 0.1]}>
        <boxGeometry args={[0.06, 0.018, 0.095]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.35} metalness={0.2} />
      </mesh>

      {/* Creative notebook & ceramic mug */}
      <mesh position={[-0.5, 0.775, 0.06]} rotation={[0, 0.18, 0]}>
        <boxGeometry args={[0.22, 0.016, 0.28]} />
        <meshStandardMaterial color={accentHex} roughness={0.72} />
      </mesh>
      <mesh position={[0.52, 0.81, -0.05]}>
        <cylinderGeometry args={[0.042, 0.038, 0.095, 10]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.25} />
      </mesh>

      {/* Ergonomic task chair tucked nicely in front */}
      <ErgonomicChair position={[0, 0, 0.62]} rotation={[0, Math.PI, 0]} accentHex={chairColor} />
    </group>
  );
}

export function FramedPoster({
  position,
  rotation = [0, 0, 0],
  headline,
  subline,
  bgHex,
  accentHex,
  shape,
  width = 1.05,
  height = 1.38
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  headline: string;
  subline: string;
  bgHex: string;
  accentHex: string;
  shape: 'circles' | 'stripes' | 'burst' | 'blocks' | 'cannes';
  width?: number;
  height?: number;
}) {
  const tex = useMemo(
    () => createPosterTexture(headline, subline, bgHex, accentHex, shape),
    [headline, subline, bgHex, accentHex, shape]
  );
  useEffect(() => () => tex?.dispose(), [tex]);

  return (
    <group position={position} rotation={rotation}>
      {/* Matte black architectural frame */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width + 0.07, height + 0.07, 0.04]} />
        <meshStandardMaterial color="#181C23" roughness={0.45} metalness={0.35} />
      </mesh>
      {/* Print canvas */}
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={tex ?? undefined} roughness={0.55} />
      </mesh>
    </group>
  );
}

export function PendantLight({
  position,
  length = 2.6,
  accentHex = '#F59E0B'
}: {
  position: [number, number, number];
  length?: number;
  accentHex?: string;
}) {
  return (
    <group position={position}>
      {/* Suspension rods */}
      {[-length * 0.36, length * 0.36].map((rx, i) => (
        <mesh key={i} position={[rx, 0.45, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.9, 6]} />
          <meshStandardMaterial color="#1F242D" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {/* Linear matte-black housing */}
      <mesh castShadow>
        <boxGeometry args={[length, 0.07, 0.1]} />
        <meshStandardMaterial color="#181C24" roughness={0.38} metalness={0.72} />
      </mesh>
      {/* Warm LED diffuser */}
      <mesh position={[0, -0.038, 0]}>
        <boxGeometry args={[length - 0.08, 0.015, 0.075]} />
        <meshStandardMaterial
          color="#FFF8EB"
          emissive={accentHex}
          emissiveIntensity={0.85}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

export function PlanterDivider({
  position,
  rotation = [0, 0, 0],
  length = 3.2
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  length?: number;
}) {
  return (
    <group position={position} rotation={rotation}>
      {/* Low oak credenza planter box */}
      <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, 0.72, 0.44]} />
        <meshStandardMaterial color="#C89B6C" roughness={0.62} />
      </mesh>
      {/* Dark charcoal base plinth */}
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[length - 0.06, 0.08, 0.38]} />
        <meshStandardMaterial color="#1B1F27" roughness={0.6} />
      </mesh>
      {/* Lush greenery row along top */}
      {[-0.36, -0.12, 0.12, 0.36].map((frac, idx) => (
        <mesh
          key={idx}
          position={[frac * length, 0.84 + (idx % 2) * 0.05, 0]}
          scale={[1.2, 0.75, 0.9]}
          castShadow
        >
          <dodecahedronGeometry args={[0.2, 1]} />
          <meshStandardMaterial color={idx % 2 === 0 ? '#2D6A4F' : '#40916C'} roughness={0.65} />
        </mesh>
      ))}
    </group>
  );
}

