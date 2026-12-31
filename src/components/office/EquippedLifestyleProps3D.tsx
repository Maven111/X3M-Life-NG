'use client';

import React from 'react';
import type { EquippedLifestyleState } from './lifestyleCatalog';

/**
 * Renders equipped desk gadgets (Laptop Stand, HP/Dell/MacBook Pro, Wireless Mouse, Flagship Phone)
 * directly on top of the player's assigned desk surface.
 */
export function EquippedDeskGear3D({
  deskPos,
  equipped
}: {
  deskPos: [number, number, number];
  equipped: EquippedLifestyleState;
}) {
  const hasStand = equipped.stand === 'gadget_laptop_stand';
  const laptopId = equipped.laptop;
  const hasMouse = equipped.mouse === 'gadget_wireless_mouse';
  const hasPhone = equipped.phone === 'gadget_smartphone';

  if (!hasStand && !laptopId && !hasMouse && !hasPhone) return null;

  // Desk top surface sits at ~0.78m above desk floor y
  const topY = deskPos[1] + 0.78;
  const standLift = hasStand ? 0.08 : 0;

  const laptopColor =
    laptopId === 'gadget_mac_laptop'
      ? '#1F2430' // Space Black MacBook Pro
      : laptopId === 'gadget_dell_laptop'
      ? '#334155' // Platinum/Slate Dell
      : '#CBD5E1'; // Silver HP

  const laptopScreenGlow =
    laptopId === 'gadget_mac_laptop'
      ? '#38BDF8'
      : laptopId === 'gadget_dell_laptop'
      ? '#60A5FA'
      : '#A7F3D0';

  return (
    <group position={[deskPos[0], topY, deskPos[2]]}>
      {/* Aluminum Laptop Stand */}
      {hasStand && (
        <group position={[0.26, 0.04, 0.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.24, 0.014, 0.22]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0, -0.025, 0.08]} castShadow>
            <boxGeometry args={[0.22, 0.045, 0.016]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.35} metalness={0.78} />
          </mesh>
          <mesh position={[0, 0.03, -0.08]} rotation={[-0.25, 0, 0]} castShadow>
            <boxGeometry args={[0.22, 0.06, 0.014]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.3} metalness={0.8} />
          </mesh>
        </group>
      )}

      {/* Equipped Laptop (HP / Dell / MacBook Pro) */}
      {laptopId && (
        <group position={[0.26, 0.012 + standLift, 0.02]}>
          {/* Base */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.31, 0.014, 0.21]} />
            <meshStandardMaterial color={laptopColor} roughness={0.28} metalness={0.72} />
          </mesh>
          {/* Open Lid */}
          <mesh position={[0, 0.095, 0.1]} rotation={[0.22, 0, 0]} castShadow>
            <boxGeometry args={[0.31, 0.19, 0.012]} />
            <meshStandardMaterial color={laptopColor} roughness={0.26} metalness={0.76} />
          </mesh>
          {/* Glowing Display */}
          <mesh position={[0, 0.095, 0.092]} rotation={[0.22, 0, 0]}>
            <planeGeometry args={[0.275, 0.16]} />
            <meshStandardMaterial
              color={laptopScreenGlow}
              emissive={laptopScreenGlow}
              emissiveIntensity={0.45}
              roughness={0.2}
            />
          </mesh>
        </group>
      )}

      {/* Wireless Mouse */}
      {hasMouse && (
        <mesh position={[-0.02, 0.016, 0.04]} castShadow>
          <boxGeometry args={[0.055, 0.024, 0.095]} />
          <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.4} />
        </mesh>
      )}

      {/* Flagship Smartphone */}
      {hasPhone && (
        <group position={[-0.24, 0.012, -0.04]} rotation={[0, 0.28, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.072, 0.011, 0.145]} />
            <meshStandardMaterial color="#0F172A" roughness={0.2} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.007, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.062, 0.132]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#0EA5E9"
              emissiveIntensity={0.35}
              roughness={0.12}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

/**
 * Renders the player's equipped vehicle (Executive SUV or Mercedes-Benz)
 * parked in Bay 2 of the interlocked parking space beside the main entrance.
 */
export function EquippedVehicle3D({ vehicleId }: { vehicleId?: string }) {
  if (!vehicleId) return null;

  const isSuv = vehicleId === 'vehicle_suv';
  const bodyColor = isSuv ? '#0F172A' : '#94A3B8'; // Obsidian SUV vs Silver-Titanium Benz
  const bodyHeight = isSuv ? 0.68 : 0.48;
  const cabinHeight = isSuv ? 0.56 : 0.42;
  const length = isSuv ? 3.85 : 3.95;

  return (
    <group position={[-4.55, 0.08, 12.6]} rotation={[0, Math.PI, 0]}>
      {/* Chassis / Lower Body */}
      <mesh position={[0, bodyHeight / 2 + 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.68, bodyHeight, length]} />
        <meshStandardMaterial color={bodyColor} roughness={0.22} metalness={0.78} />
      </mesh>
      {/* Cabin */}
      <mesh position={[0, bodyHeight + cabinHeight / 2 + 0.2, -0.15]} castShadow>
        <boxGeometry args={[1.48, cabinHeight, isSuv ? 2.45 : 2.05]} />
        <meshStandardMaterial color={bodyColor} roughness={0.2} metalness={0.82} />
      </mesh>
      {/* Tinted Windshield & Side Glass */}
      <mesh position={[0, bodyHeight + cabinHeight / 2 + 0.2, -0.15]}>
        <boxGeometry args={[1.51, cabinHeight * 0.68, isSuv ? 2.15 : 1.72]} />
        <meshStandardMaterial color="#0B1120" roughness={0.12} metalness={0.9} />
      </mesh>
      {/* Headlights */}
      {[-0.58, 0.58].map((lx) => (
        <mesh key={lx} position={[lx, bodyHeight * 0.65 + 0.24, length / 2 + 0.01]}>
          <boxGeometry args={[0.32, 0.14, 0.04]} />
          <meshStandardMaterial
            color="#FEF3C7"
            emissive="#FDE68A"
            emissiveIntensity={0.65}
            roughness={0.1}
          />
        </mesh>
      ))}
      {/* Taillights */}
      {[-0.58, 0.58].map((lx) => (
        <mesh key={lx} position={[lx, bodyHeight * 0.65 + 0.24, -length / 2 - 0.01]}>
          <boxGeometry args={[0.34, 0.12, 0.04]} />
          <meshStandardMaterial
            color="#EF4444"
            emissive="#DC2626"
            emissiveIntensity={0.55}
            roughness={0.15}
          />
        </mesh>
      ))}
      {/* 4 Wheels */}
      {[
        [-0.84, 0.34, 1.2],
        [0.84, 0.34, 1.2],
        [-0.84, 0.34, -1.2],
        [0.84, 0.34, -1.2]
      ].map(([wx, wy, wz], idx) => (
        <group key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.34, 0.34, 0.24, 16]} />
            <meshStandardMaterial color="#111827" roughness={0.85} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.19, 0.19, 0.26, 12]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.22} metalness={0.88} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
