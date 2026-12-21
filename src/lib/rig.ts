import * as THREE from 'three';
import gsap from 'gsap';
import type { RoomId } from './content';
import { DOOR_X, hallPose, smooth, type CardPose } from './layout';
import { getState, setState } from './store';

/**
 * Mutable per-frame state shared by the 3D scene and the DOM overlays.
 * Nothing in here triggers React renders.
 */
interface DoorAnim {
  open: number; // 0 closed, 1 fully open
  handle: number; // 0 rest, 1 turned
  hover: number; // 0..1
  through: number; // 0 = light-filled doorway, 1 = camera passed through (glow gone)
}

interface Flight {
  t: number;
  curve: THREE.CatmullRomCurve3;
  look: (t: number, out: THREE.Vector3) => void;
}

export const rig = {
  aspect: 1,
  /** Scroll progress through the door hall section, 0..1. */
  hallP: 0,
  hallEl: null as HTMLElement | null,
  /** Drone position along the room path, measured in cards (0 = first card). */
  roomS: 0,
  roomScrollLocked: false,
  /** Card the drone last came to rest at. */
  settledCard: 0,
  autoScrollUntil: 0,
  /** Measured height of one room scroll block in px (0 until measured). */
  blockH: 0,
  /** 0..1 fade for the room's cards while flying in/out. */
  roomReveal: 0,
  poses: [] as CardPose[],
  posesRoom: null as RoomId | null,
  roomCurve: null as THREE.CatmullRomCurve3 | null,
  flight: null as Flight | null,
  camPos: new THREE.Vector3(0, 2.5, 12),
  camLook: new THREE.Vector3(0, 1, 0),
  door: {
    tech: { open: 0, handle: 0, hover: 0, through: 0 },
    projects: { open: 0, handle: 0, hover: 0, through: 0 },
    contact: { open: 0, handle: 0, hover: 0, through: 0 },
  } as Record<RoomId, DoorAnim>,
  doorButtons: {} as Partial<Record<RoomId, HTMLElement>>,
  counterEl: null as HTMLElement | null,
  overlayEl: null as HTMLElement | null,
};

export function setRoomPoses(poses: CardPose[], room: RoomId) {
  rig.poses = poses;
  rig.posesRoom = room;
  rig.roomCurve = poses.length > 1 ? new THREE.CatmullRomCurve3(poses.map((p) => p.stop), false, 'centripetal') : null;
}


/** Camera pose at position s along the room path. */
export function roomPoseAt(s: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  const n = rig.poses.length;
  if (n === 0) return;
  if (n === 1 || !rig.roomCurve) {
    outPos.copy(rig.poses[0].stop);
    outLook.copy(rig.poses[0].pos);
    return;
  }
  const c = THREE.MathUtils.clamp(s, 0, n - 1);
  rig.roomCurve.getPoint(c / (n - 1), outPos);
  const k = Math.min(Math.floor(c), n - 2);
  outLook.copy(rig.poses[k].pos).lerp(rig.poses[k + 1].pos, smooth(c - k));
}

const doorLook = (room: RoomId) => new THREE.Vector3(DOOR_X[room], 1.28, -2.5);

let active: gsap.core.Timeline | null = null;

/** Wait (a few frames at most) until the room's drone path is registered by the 3D scene. */
export function whenRoomReady(room: RoomId, cb: () => void, tries = 120) {
  if (rig.posesRoom === room && rig.poses.length > 0) cb();
  else if (tries > 0) requestAnimationFrame(() => whenRoomReady(room, cb, tries - 1));
}

export function flyIn(room: RoomId, onDone?: () => void) {
  if (rig.posesRoom !== room || rig.poses.length === 0) return;
  active?.kill();
  const x = DOOR_X[room];
  const first = rig.poses[0];
  const start = rig.camPos.clone();
  const startLook = rig.camLook.clone();
  const p2 = new THREE.Vector3(x, 1.3, -0.15);
  const curve = new THREE.CatmullRomCurve3(
    [start, new THREE.Vector3(x, 1.33, 1.8), p2, p2.clone().lerp(first.stop, 0.5).setX(THREE.MathUtils.lerp(x, first.stop.x, 0.35)), first.stop],
    false,
    'centripetal',
  );
  const lookA = doorLook(room);
  const flight: Flight = {
    t: 0,
    curve,
    look: (t, out) => {
      if (t < 0.3) out.copy(startLook).lerp(lookA, smooth(t / 0.3));
      else out.copy(lookA).lerp(first.pos, smooth((t - 0.3) / 0.7));
    },
  };
  rig.flight = flight;
  rig.roomS = 0;
  rig.settledCard = 0;
  rig.roomReveal = 0;
  rig.roomScrollLocked = true;
  const d = rig.door[room];
  setState({ mode: 'flying-in', room });

  const fly = 2.7;
  active = gsap
    .timeline({
      onComplete: () => {
        rig.flight = null;
        rig.roomScrollLocked = false;
        setState({ mode: 'room' });
        onDone?.();
      },
    })
    .to(d, { handle: 1, duration: 0.22, ease: 'power2.out' }, 0)
    .to(d, { open: 1, duration: 1.35, ease: 'power2.inOut' }, 0.14)
    .to(d, { handle: 0, duration: 0.35, ease: 'power2.inOut' }, 0.55)
    .to(flight, { t: 1, duration: fly, ease: 'power2.inOut' }, 0.35)
    .to(d, { through: 1, duration: 0.55, ease: 'power1.in' }, 0.35 + fly * 0.36)
    .to(rig, { roomReveal: 1, duration: 1.4, ease: 'power2.out' }, 0.35 + fly * 0.4);
}

export function flyOut(onDone?: () => void) {
  const room = getState().room;
  if (!room) return;
  active?.kill();
  const x = DOOR_X[room];
  const first = rig.poses[0];
  const d = rig.door[room];
  const hallPos = new THREE.Vector3();
  const hallLook = new THREE.Vector3();
  hallPose(1, rig.aspect, hallPos, hallLook);
  const p2 = new THREE.Vector3(x, 1.3, -0.15);
  const curve = new THREE.CatmullRomCurve3(
    [first.stop, p2.clone().lerp(first.stop, 0.5).setX(THREE.MathUtils.lerp(x, first.stop.x, 0.35)), p2, new THREE.Vector3(x, 1.33, 1.8), hallPos],
    false,
    'centripetal',
  );
  const lookA = doorLook(room);
  const flight: Flight = {
    t: 0,
    curve,
    look: (t, out) => {
      if (t < 0.55) out.copy(first.pos).lerp(lookA, smooth(t / 0.55));
      else out.copy(lookA).lerp(hallLook, smooth((t - 0.55) / 0.45));
    },
  };
  rig.roomScrollLocked = true;
  setState({ mode: 'flying-out' });

  // First glide back to the first card along the room path, then reverse out through the door.
  const back = Math.min(0.5 + rig.roomS * 0.35, 1.8);
  const fly = 2.3;
  active = gsap
    .timeline({
      onComplete: () => {
        rig.flight = null;
        rig.roomScrollLocked = false;
        d.through = 0;
        setState({ mode: 'landing', room: null });
        onDone?.();
      },
    })
    .to(rig, { roomS: 0, duration: back, ease: 'power2.inOut' }, 0)
    .add(() => {
      rig.flight = flight;
    }, back)
    .to(flight, { t: 1, duration: fly, ease: 'power2.inOut' }, back)
    .to(rig, { roomReveal: 0, duration: 0.8, ease: 'power1.in' }, back + 0.2)
    .to(d, { through: 0, duration: 0.5, ease: 'power1.out' }, back + fly * 0.35)
    .to(d, { open: 0, duration: 1.2, ease: 'power2.inOut' }, back + fly * 0.62);
}

/** Jump straight to a state without animation (reduced motion, resize while in a room). */
export function snapToRoomStart() {
  rig.flight = null;
  rig.roomS = 0;
  rig.roomReveal = 1;
}

if (import.meta.env.DEV) (window as unknown as { __rig: typeof rig }).__rig = rig;
