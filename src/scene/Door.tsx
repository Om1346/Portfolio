import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { RoomId } from '../lib/content';
import { DOOR_H, DOOR_W, WALL_T } from '../lib/layout';
import { rig } from '../lib/rig';

export interface DoorMaterials {
  leaf: THREE.Material;
  trim: THREE.Material;
  brass: THREE.Material;
  glowTex: THREE.Texture;
}

const LEAF_W = DOOR_W - 0.02;
const LEAF_H = DOOR_H - 0.03;
const LEAF_T = 0.055;
const BOTTOM_GAP = 0.025;

/** Raised panel with bevelled edges, the classic look of a panelled wooden door. */
function panelGeometry(w: number, h: number) {
  const r = 0.012;
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.034,
    bevelSegments: 2,
    curveSegments: 3,
  });
  // Planar UVs so the wood grain runs vertically across each panel.
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) * 0.9 + 0.5, pos.getY(i) * 0.35 + 0.5);
  return geo;
}

/** Panel layout (leaf-local, origin at leaf centre): two tall upper panels, two short lower panels. */
function panelLayout() {
  const stile = 0.135;
  const mullion = 0.1;
  const topRail = 0.13;
  const bottomRail = 0.25;
  const lockY = -LEAF_H / 2 + 0.98;
  const lockH = 0.2;
  const pw = (LEAF_W - stile * 2 - mullion) / 2;
  const upTop = LEAF_H / 2 - topRail;
  const upBot = lockY + lockH / 2;
  const loTop = lockY - lockH / 2;
  const loBot = -LEAF_H / 2 + bottomRail;
  const cx = mullion / 2 + pw / 2;
  return [
    { x: -cx, y: (upTop + upBot) / 2, w: pw, h: upTop - upBot },
    { x: cx, y: (upTop + upBot) / 2, w: pw, h: upTop - upBot },
    { x: -cx, y: (loTop + loBot) / 2, w: pw, h: loTop - loBot },
    { x: cx, y: (loTop + loBot) / 2, w: pw, h: loTop - loBot },
  ];
}

function Handle({ brass, handleRef, side }: { brass: THREE.Material; handleRef: (g: THREE.Group | null) => void; side: 1 | -1 }) {
  // Lever on the latch side (right edge), mirrored for the back of the door.
  return (
    <group position={[LEAF_W / 2 - 0.085, -LEAF_H / 2 + 1.0, (side * LEAF_T) / 2]} rotation={[0, side === 1 ? 0 : Math.PI, 0]}>
      <mesh material={brass} position={[0, -0.02, 0.006]}>
        <boxGeometry args={[0.05, 0.24, 0.012]} />
      </mesh>
      <mesh material={brass} position={[0, -0.09, 0.013]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.004, 12]} />
      </mesh>
      <group ref={handleRef} position={[0, 0.03, 0.03]}>
        <mesh material={brass} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.026, 0.045, 20]} />
        </mesh>
        <mesh material={brass} position={[side === 1 ? -0.065 : -0.065, 0, 0.018]}>
          <boxGeometry args={[0.13, 0.02, 0.018]} />
        </mesh>
        <mesh material={brass} position={[-0.13, 0, 0.018]}>
          <sphereGeometry args={[0.014, 12, 10]} />
        </mesh>
      </group>
    </group>
  );
}

export function Door({ id, x, materials, plaque }: { id: RoomId; x: number; materials: DoorMaterials; plaque: THREE.Texture | null }) {
  const leaf = useRef<THREE.Group>(null);
  const handles = useRef<THREE.Group[]>([]);
  const glowMat = useRef<THREE.MeshBasicMaterial>(null);
  const spillMat = useRef<THREE.MeshBasicMaterial>(null);
  const light = useRef<THREE.PointLight>(null);
  const spot = useRef<THREE.SpotLight>(null);

  const panels = useMemo(() => panelLayout().map((p) => ({ ...p, geo: panelGeometry(p.w, p.h) })), []);
  const plaqueMat = useMemo(
    () => (plaque ? new THREE.MeshStandardMaterial({ map: plaque, metalness: 0.85, roughness: 0.38 }) : null),
    [plaque],
  );
  const spotTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0.9, 0); // local to the door group
    return o;
  }, []);

  useFrame(() => {
    const d = rig.door[id];
    if (leaf.current) leaf.current.rotation.y = d.open * 1.55 + d.hover * 0.07;
    handles.current.forEach((h) => h && (h.rotation.z = -(d.handle * 0.55 + d.hover * 0.12)));
    const lit = 1 - d.through;
    if (glowMat.current) glowMat.current.opacity = lit;
    if (spillMat.current) spillMat.current.opacity = (0.22 + d.hover * 0.25 + d.open * 0.55) * (0.4 + 0.6 * lit);
    if (light.current) light.current.intensity = (0.5 + d.hover * 0.8 + d.open * 5) * lit;
    if (spot.current) spot.current.intensity = 9 + d.hover * 4;
  });

  const hingeX = -LEAF_W / 2;
  const leafZ = -WALL_T / 2;
  const leafY = BOTTOM_GAP + LEAF_H / 2;

  return (
    <group position={[x, 0, 0]}>
      {/* Warm light inside the room: seen through the gaps around the closed door, and flooding out when it opens. */}
      <mesh position={[0, DOOR_H / 2, -WALL_T - 0.02]}>
        <planeGeometry args={[DOOR_W + 0.06, DOOR_H + 0.04]} />
        <meshBasicMaterial ref={glowMat} color="#ffc887" toneMapped={false} transparent />
      </mesh>

      {/* Door leaf, hinged on its left edge. */}
      <group ref={leaf} position={[hingeX, leafY, leafZ]}>
        <group position={[LEAF_W / 2, 0, 0]}>
          <mesh material={materials.leaf}>
            <boxGeometry args={[LEAF_W, LEAF_H, LEAF_T]} />
          </mesh>
          {panels.map((p, i) => (
            <group key={i}>
              <mesh geometry={p.geo} material={materials.leaf} position={[p.x, p.y, LEAF_T / 2 - 0.004]} />
              <mesh geometry={p.geo} material={materials.leaf} position={[p.x, p.y, -LEAF_T / 2 + 0.004]} rotation={[0, Math.PI, 0]} />
            </group>
          ))}
          {plaqueMat && (
            <mesh material={plaqueMat} position={[0, LEAF_H / 2 - 0.62, LEAF_T / 2 + 0.024]}>
              <boxGeometry args={[0.72, 0.18, 0.008]} />
            </mesh>
          )}
          <Handle brass={materials.brass} side={1} handleRef={(g) => g && (handles.current[0] = g)} />
          <Handle brass={materials.brass} side={-1} handleRef={(g) => g && (handles.current[1] = g)} />
          {/* Hinges */}
          {[0.75, -0.8].map((hy) => (
            <mesh key={hy} material={materials.brass} position={[-LEAF_W / 2 + 0.004, hy, LEAF_T / 2 - 0.01]}>
              <boxGeometry args={[0.02, 0.1, 0.022]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Casing around the opening. */}
      <mesh material={materials.trim} position={[-DOOR_W / 2 - 0.08, (DOOR_H + 0.12) / 2, 0.025]}>
        <boxGeometry args={[0.16, DOOR_H + 0.12, 0.05]} />
      </mesh>
      <mesh material={materials.trim} position={[DOOR_W / 2 + 0.08, (DOOR_H + 0.12) / 2, 0.025]}>
        <boxGeometry args={[0.16, DOOR_H + 0.12, 0.05]} />
      </mesh>
      <mesh material={materials.trim} position={[0, DOOR_H + 0.12, 0.03]}>
        <boxGeometry args={[DOOR_W + 0.44, 0.2, 0.06]} />
      </mesh>
      <mesh material={materials.trim} position={[0, DOOR_H + 0.235, 0.05]}>
        <boxGeometry args={[DOOR_W + 0.56, 0.05, 0.1]} />
      </mesh>
      {/* Jambs inside the wall opening. */}
      <mesh material={materials.trim} position={[-DOOR_W / 2 - 0.01, DOOR_H / 2, -WALL_T / 2]}>
        <boxGeometry args={[0.02, DOOR_H, WALL_T]} />
      </mesh>
      <mesh material={materials.trim} position={[DOOR_W / 2 + 0.01, DOOR_H / 2, -WALL_T / 2]}>
        <boxGeometry args={[0.02, DOOR_H, WALL_T]} />
      </mesh>
      <mesh material={materials.trim} position={[0, DOOR_H + 0.01, -WALL_T / 2]}>
        <boxGeometry args={[DOOR_W + 0.04, 0.02, WALL_T]} />
      </mesh>

      {/* Light spilling onto the floor from under the door. */}
      <mesh position={[0, 0.003, 0.75]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[DOOR_W * 1.9, 1.7]} />
        <meshBasicMaterial
          ref={spillMat}
          map={materials.glowTex}
          color="#ffb867"
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <pointLight ref={light} position={[0, 0.18, 0.35]} color="#ffb867" distance={3.2} decay={2} />

      {/* Gallery-style lamp above each door. */}
      <primitive object={spotTarget} />
      <spotLight
        ref={spot}
        position={[0, 3.9, 1.7]}
        target={spotTarget}
        color="#ffd6a3"
        angle={0.5}
        penumbra={0.75}
        decay={1.6}
        distance={9}
      />
    </group>
  );
}
