import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { cardsFor, projects, type RoomId } from '../lib/content';
import { markerBetween, roomPoses } from '../lib/layout';
import { rig, setRoomPoses } from '../lib/rig';
import { getState } from '../lib/store';
import { quality } from '../lib/device';
import { CardBody } from '../ui/Cards';
import { setStyle } from './CameraRig';
import { makeRadialTexture } from './textures';

/** Rough rendered height of each room's cards in CSS px, used to choose how close the drone hovers. */
const CARD_HEIGHT: Record<RoomId, number> = { tech: 340, projects: 500, contact: 260 };

const glowTex = makeRadialTexture(128, 2.4);
const mobile = quality().mobile;

export function Room({ room }: { room: RoomId }) {
  const { size } = useThree();
  const aspect = size.width / size.height;
  const cards = useMemo(() => cardsFor(room), [room]);
  const gapAfter = room === 'projects' ? projects.completed.length - 1 : -1;
  const poses = useMemo(() => roomPoses(room, cards.length, aspect, CARD_HEIGHT[room], gapAfter), [room, cards.length, aspect, gapAfter]);

  // Register the drone path before the first frame of the flight is computed.
  useLayoutEffect(() => setRoomPoses(poses, room), [poses, room]);

  const groups = useRef<(THREE.Group | null)[]>([]);
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const glows = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const marker = useRef<HTMLDivElement>(null);
  const markerPos = useMemo(
    () => (gapAfter >= 0 && poses[gapAfter + 1] ? markerBetween(poses[gapAfter], poses[gapAfter + 1], aspect) : null),
    [poses, gapAfter, aspect],
  );

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    // Safety net: once settled in the room, cards are always fully revealed.
    if (getState().mode === 'room' && !rig.flight && rig.roomReveal < 1) rig.roomReveal = Math.min(1, rig.roomReveal + dt * 2);
    const s = rig.roomS;
    const reveal = rig.roomReveal;
    cards.forEach((_, k) => {
      const g = groups.current[k];
      // Gentle float on desktop. Phones keep cards still so a resting screen needs no redraws.
      if (g && !mobile) g.position.y = poses[k].pos.y + Math.sin(t * 0.55 + k * 1.7) * 0.022;
      const delta = k - s;
      // Focused card is fully visible; cards ahead fade with distance; passed cards disappear quickly.
      let vis = delta < 0 ? Math.max(0, 1 + delta * 2.6) : Math.max(0.1, 1 - Math.max(0, delta - 0.2));
      // How far in front of the card the camera is. HTML can't be clipped by the 3D scene, so a card
      // the camera has reached (or passed) must be hidden or it would balloon across the screen.
      const p = poses[k];
      const depth = (rig.camPos.x - p.pos.x) * Math.sin(p.rotY) + (rig.camPos.z - p.pos.z) * Math.cos(p.rotY);
      vis *= THREE.MathUtils.clamp((depth - 0.35) / 0.5, 0, 1);
      vis *= reveal;
      const el = els.current[k];
      if (el) {
        setStyle(el, 'opacity', vis.toFixed(2));
        setStyle(el, 'visibility', vis < 0.01 ? 'hidden' : 'visible');
        const focused = Math.abs(delta) < 0.45 && reveal > 0.9;
        setStyle(el, 'pointerEvents', focused ? 'auto' : 'none');
        if (el.inert === focused) el.inert = !focused;
      }
      const gm = glows.current[k];
      if (gm) gm.opacity = 0.5 * vis;
    });
    if (marker.current && markerPos) {
      const delta = gapAfter + 0.5 - s;
      const ahead = THREE.MathUtils.clamp((rig.camPos.z - markerPos.z - 1.6) / 1.2, 0, 1);
      const o = Math.max(0, 1 - Math.abs(delta) * 0.7) * reveal * ahead;
      setStyle(marker.current, 'opacity', o.toFixed(2));
      setStyle(marker.current, 'visibility', o < 0.01 ? 'hidden' : 'visible');
    }
  });

  return (
    <group>
      {cards.map((card, k) => (
        <group key={card.key} ref={(g) => void (groups.current[k] = g)} position={poses[k].pos} rotation={[0, poses[k].rotY, 0]}>
          <mesh position={[0, 0, -0.12]}>
            <planeGeometry args={[3.4, 3.4]} />
            <meshBasicMaterial
              ref={(m) => void (glows.current[k] = m)}
              map={glowTex}
              color="#f0a65a"
              transparent
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
          <Html transform distanceFactor={1} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <div ref={(el) => void (els.current[k] = el)} style={{ opacity: 0 }}>
              <CardBody card={card} />
            </div>
          </Html>
        </group>
      ))}

      {markerPos && (
        <Html transform distanceFactor={1} position={markerPos} zIndexRange={[10, 0]}>
          <div ref={marker} aria-hidden="true" className={`${aspect < 1 ? 'text-[64px]' : 'text-[84px]'} font-semibold tracking-[-0.04em] whitespace-nowrap text-lamp/90`} style={{ opacity: 0 }}>
            Ongoing Stuff
          </div>
        </Html>
      )}
    </group>
  );
}
