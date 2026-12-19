import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { DOORS } from '../lib/content';
import { DOOR_H, DOOR_W, DOOR_X, WALL_T } from '../lib/layout';
import { quality } from '../lib/device';
import { makePlaqueTexture, makeRadialTexture, makeWoodTexture } from './textures';
import { Door, type DoorMaterials } from './Door';

const WALL_HALF = 9;
const WALL_H = 4.6;

/** Wall made of boxes around the three door openings. */
function wallPieces() {
  const openings = Object.values(DOOR_X)
    .sort((a, b) => a - b)
    .map((x) => [x - DOOR_W / 2 - 0.02, x + DOOR_W / 2 + 0.02] as const);
  const pieces: { x: number; y: number; w: number; h: number }[] = [];
  let cursor = -WALL_HALF;
  for (const [l, r] of openings) {
    pieces.push({ x: (cursor + l) / 2, y: WALL_H / 2, w: l - cursor, h: WALL_H });
    const top = DOOR_H + 0.02;
    pieces.push({ x: (l + r) / 2, y: (top + WALL_H) / 2, w: r - l, h: WALL_H - top });
    cursor = r;
  }
  pieces.push({ x: (cursor + WALL_HALF) / 2, y: WALL_H / 2, w: WALL_HALF - cursor, h: WALL_H });
  return pieces;
}

export function Hall() {
  const q = useMemo(quality, []);

  const materials = useMemo<DoorMaterials & { wall: THREE.Material; floor: THREE.Material; base: THREE.Material }>(() => {
    const oak = makeWoodTexture({ width: q.woodRes / 2, height: q.woodRes, seed: 11, light: [122, 78, 45], dark: [66, 38, 20] });
    const trimWood = makeWoodTexture({ width: q.woodRes / 4, height: q.woodRes / 2, seed: 29, light: [86, 56, 34], dark: [40, 24, 13] });
    oak.map.repeat.set(1, 1);
    const leaf = new THREE.MeshStandardMaterial({
      map: oak.map,
      bumpMap: oak.bump,
      bumpScale: 0.6,
      roughness: 0.52,
      metalness: 0,
      envMapIntensity: 0.55,
    });
    const trim = new THREE.MeshStandardMaterial({
      map: trimWood.map,
      bumpMap: trimWood.bump,
      bumpScale: 0.4,
      roughness: 0.6,
      envMapIntensity: 0.4,
    });
    const brass = new THREE.MeshStandardMaterial({ color: '#c39a52', metalness: 1, roughness: 0.3, envMapIntensity: 1.1 });
    const wall = new THREE.MeshStandardMaterial({ color: '#2a231e', roughness: 0.92, envMapIntensity: 0.25 });
    const floor = new THREE.MeshStandardMaterial({ color: '#1a1512', roughness: 0.42, metalness: 0.0, envMapIntensity: 0.35 });
    const base = new THREE.MeshStandardMaterial({ color: '#16110d', roughness: 0.55 });
    return { leaf, trim, brass, wall, floor, base, glowTex: makeRadialTexture(128, 1.8) };
  }, [q.woodRes]);

  // Plaques are drawn with the site font, so wait until it is loaded.
  const [plaques, setPlaques] = useState<Record<string, THREE.Texture> | null>(null);
  useEffect(() => {
    let alive = true;
    document.fonts.load('600 64px "Geist Variable"').finally(() => {
      if (!alive) return;
      setPlaques(Object.fromEntries(DOORS.map((d) => [d.id, makePlaqueTexture(d.label)])));
    });
    return () => {
      alive = false;
    };
  }, []);

  const pieces = useMemo(wallPieces, []);

  return (
    <group>
      <ambientLight intensity={0.12} color="#ffe2c4" />
      <hemisphereLight args={['#ffe6cc', '#120d0a', 0.22]} />

      {pieces.map((p, i) => (
        <mesh key={i} material={materials.wall} position={[p.x, p.y, -WALL_T / 2]}>
          <boxGeometry args={[p.w, p.h, WALL_T]} />
        </mesh>
      ))}

      {/* Skirting board between the doors. */}
      {pieces
        .filter((p) => p.h === WALL_H)
        .map((p, i) => (
          <mesh key={`b${i}`} material={materials.base} position={[p.x, 0.07, 0.012]}>
            <boxGeometry args={[p.w, 0.14, 0.024]} />
          </mesh>
        ))}

      {/* Floor of the hall only: beyond the doors there is no floor, just dark space. */}
      <mesh material={materials.floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 8]}>
        <planeGeometry args={[WALL_HALF * 2, 16]} />
      </mesh>

      {DOORS.map((d) => (
        <Door key={d.id} id={d.id} x={DOOR_X[d.id]} materials={materials} plaque={plaques?.[d.id] ?? null} />
      ))}
    </group>
  );
}
