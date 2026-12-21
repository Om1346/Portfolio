import * as THREE from 'three';
import type { RoomId } from './content';

/**
 * World layout. Units are roughly metres.
 * The wall's front face sits at z = 0; the hall is z > 0, the dark rooms are z < 0.
 */
export const DOOR_W = 1.1;
export const DOOR_H = 2.3;
export const WALL_T = 0.3;
export const DOOR_SPACING = 1.75;
export const FOV = 50;

export const DOOR_X: Record<RoomId, number> = {
  tech: -DOOR_SPACING,
  projects: 0,
  contact: DOOR_SPACING,
};

export const HALL_TARGET = new THREE.Vector3(0, 1.2, 0);

const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Distance at which all three doors (plus the labels under them) fit the screen. */
function hallDistance(aspect: number) {
  const fitW = DOOR_SPACING * 2 + DOOR_W + 1.1;
  const fitH = 3.7;
  return Math.max(fitH / 2 / tanHalf, fitW / 2 / (tanHalf * aspect));
}

/** Camera pose in the door hall for scroll progress p (0 = arriving, 1 = doors framed). */
export function hallPose(p: number, aspect: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  const d = hallDistance(aspect);
  const e = smooth(THREE.MathUtils.clamp(p / 0.72, 0, 1));
  outPos.set(0, THREE.MathUtils.lerp(2.5, 1.32, e), THREE.MathUtils.lerp(d * 1.6, d, e));
  outLook.set(0, THREE.MathUtils.lerp(1.0, HALL_TARGET.y, e), 0);
}

export interface CardPose {
  pos: THREE.Vector3;
  rotY: number;
  stop: THREE.Vector3;
}

const OFF_X = [0, 0.85, -0.8, 0.7, -0.85, 0.6, -0.7];
const OFF_Y = [0, 0.22, -0.18, 0.26, -0.12, 0.2, -0.2];

/** Card size in world units: 1 CSS px = 1/400 unit (drei Html, distanceFactor 1). */
export const CARD_PX = 520;
export const PX_TO_WORLD = 1 / 400;

/** How far the drone hovers in front of a card so it fills the screen nicely. */
export function cardDistance(aspect: number, cardHeightPx: number) {
  const w = CARD_PX * PX_TO_WORLD;
  const h = cardHeightPx * PX_TO_WORLD;
  const byHeight = h / 0.78 / 2 / tanHalf;
  const byWidth = w / 0.88 / 2 / (tanHalf * aspect);
  return Math.max(byHeight, byWidth);
}

/**
 * Card poses for a room. Cards weave left/right and up/down as they go deeper,
 * so the drone turns and banks slightly between them instead of moving in a straight line.
 * `gapAfter` adds extra depth after an index (e.g. between completed and ongoing projects).
 */
export function roomPoses(room: RoomId, count: number, aspect: number, cardHeightPx: number, gapAfter = -1): CardPose[] {
  const x0 = DOOR_X[room];
  const d = cardDistance(aspect, cardHeightPx);
  const poses: CardPose[] = [];
  let z = -2.4 - d * 0.4;
  for (let k = 0; k < count; k++) {
    if (k > 0) z -= 3.1;
    if (k > 0 && k - 1 === gapAfter) z -= 1.8;
    const offX = OFF_X[k % OFF_X.length] * Math.min(1, aspect);
    const pos = new THREE.Vector3(x0 + offX, 1.3 + OFF_Y[k % OFF_Y.length], z);
    const rotY = -offX * 0.28;
    const stop = pos.clone().add(new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY)).multiplyScalar(d));
    poses.push({ pos, rotY, stop });
  }
  return poses;
}

/** Midpoint marker position between two card groups (used for the "Ongoing" label). */
export function markerBetween(a: CardPose, b: CardPose, aspect = 1.6) {
  // Portrait screens: cards fill the width, so lift the label clear of the card in front of it.
  return a.pos.clone().lerp(b.pos, 0.62).add(new THREE.Vector3(0, aspect < 1 ? 1.15 : 0.55, 0));
}

export { smooth };
