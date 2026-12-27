import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DOORS } from '../lib/content';
import { DOOR_H, DOOR_W, DOOR_X, hallPose } from '../lib/layout';
import { rig, roomPoseAt } from '../lib/rig';
import { getState } from '../lib/store';
import { quality } from '../lib/device';

const mobile = quality().mobile;

const pos = new THREE.Vector3();
const look = new THREE.Vector3();
const corner = new THREE.Vector3();

/**
 * Owns the camera. Each frame picks the pose from whichever phase is active:
 * hall (scroll-linked), flight (GSAP timeline), or room (scroll-linked, damped like a drone).
 * Also keeps the HTML door buttons glued to the doors on screen.
 */
export function CameraRig({ reduced }: { reduced: boolean }) {
  const { camera, size, invalidate } = useThree();

  useFrame(({ clock }, dt) => {
    const aspect = size.width / size.height;
    rig.aspect = aspect;
    const { mode } = getState();

    if (rig.flight) {
      rig.flight.curve.getPoint(rig.flight.t, pos);
      rig.flight.look(rig.flight.t, look);
    } else if (mode === 'room' || mode === 'flying-out') {
      if (!rig.roomScrollLocked) {
        const block = roomBlock();
        const target = THREE.MathUtils.clamp(window.scrollY / block, 0, Math.max(0, rig.poses.length - 1));
        rig.roomS += (target - rig.roomS) * (1 - Math.exp(-dt * 3.4));
        settleOnCard(block);
      }
      roomPoseAt(rig.roomS, pos, look);
      // A drone never hangs perfectly still (desktop only: on phones a resting screen should cost nothing).
      if (!mobile) {
        const t = clock.elapsedTime;
        pos.x += Math.sin(t * 0.61) * 0.012;
        pos.y += Math.sin(t * 0.83) * 0.01;
      }
      // On-demand rendering: keep asking for frames until the drone has settled on its card.
      if (mobile) {
        const block = roomBlock();
        const target = THREE.MathUtils.clamp(window.scrollY / block, 0, Math.max(0, rig.poses.length - 1));
        if (Math.abs(target - rig.roomS) > 0.0005 || performance.now() - settle.changedAt < 400 || rig.roomReveal < 1) invalidate();
      }
      if (rig.counterEl) {
        const label = `${Math.round(rig.roomS) + 1} / ${rig.poses.length}`;
        if (rig.counterEl.textContent !== label) rig.counterEl.textContent = label;
      }
    } else {
      if (rig.hallEl) {
        const r = rig.hallEl.getBoundingClientRect();
        rig.hallP = THREE.MathUtils.clamp((window.innerHeight - r.top) / r.height, 0, 1);
      }
      // Reduced motion: the camera stays put; hallP still tells the door labels when to show.
      hallPose(reduced ? 1 : rig.hallP, aspect, pos, look);
    }

    camera.position.copy(pos);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    rig.camPos.copy(pos);
    rig.camLook.copy(look);

    if (rig.overlayEl) {
      const show = mode === 'landing' ? THREE.MathUtils.smoothstep(rig.hallP, 0.55, 0.8) : 0;
      setStyle(rig.overlayEl, 'opacity', show.toFixed(2));
      setStyle(rig.overlayEl, 'visibility', show < 0.02 ? 'hidden' : 'visible');
    }
    if (mode === 'landing') syncDoorButtons(camera, size.width, size.height);
  });

  return null;
}

/**
 * One scroll gesture = one card. Scrolling stays native; once it comes to rest between two cards,
 * glide on to the next card in the direction the visitor was scrolling (or back, for a tiny nudge).
 */
const settle = { lastY: -1, lastMove: 0, changedAt: 0 };

/** Height of one card's scroll block, measured from the page (stable while a phone's address bar slides). */
export const roomBlock = () => rig.blockH || window.innerHeight;
function settleOnCard(block: number) {
  const now = performance.now();
  const y = window.scrollY;
  if (y !== settle.lastY) {
    settle.lastY = y;
    settle.lastMove = now;
    settle.changedAt = now;
    return;
  }
  if (now - settle.lastMove < 140) return;
  const n = rig.poses.length;
  const pos = y / block;
  // While gliding to a card (button press or a previous settle), don't second-guess it.
  if (now < rig.autoScrollUntil && Math.abs(pos - rig.settledCard) > 0.003) return;
  const diff = pos - rig.settledCard;
  let target = rig.settledCard;
  if (diff > 0.1) target = Math.max(rig.settledCard + 1, Math.round(pos));
  else if (diff < -0.1) target = Math.min(rig.settledCard - 1, Math.round(pos));
  target = THREE.MathUtils.clamp(target, 0, n - 1);
  rig.settledCard = target;
  if (Math.abs(pos - target) > 0.003) {
    rig.autoScrollUntil = now + 1200;
    window.scrollTo({ top: target * block, behavior: 'smooth' });
  }
  settle.lastMove = now + 10_000; // wait for the next real movement
}

/** Position each door's HTML button exactly over the door on screen. */
function syncDoorButtons(camera: THREE.Camera, w: number, h: number) {
  for (const d of DOORS) {
    const el = rig.doorButtons[d.id];
    if (!el) continue;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [cx, cy] of [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [1, 1],
    ]) {
      corner.set(DOOR_X[d.id] + (cx * DOOR_W) / 2, cy * DOOR_H, 0).project(camera);
      const sx = (corner.x * 0.5 + 0.5) * w;
      const sy = (-corner.y * 0.5 + 0.5) * h;
      minX = Math.min(minX, sx);
      maxX = Math.max(maxX, sx);
      minY = Math.min(minY, sy);
      maxY = Math.max(maxY, sy);
    }
    setStyle(el, 'transform', `translate(${minX.toFixed(1)}px, ${minY.toFixed(1)}px)`);
    // Width/height trigger layout, so only touch them when the door's size on screen really changes.
    setStyle(el, 'width', `${Math.round(maxX - minX)}px`);
    setStyle(el, 'height', `${Math.round(maxY - minY)}px`);
  }
}

/** Write an inline style only when it differs from the last value written (no per-frame style churn). */
const written = new WeakMap<HTMLElement, Record<string, string>>();
export function setStyle(el: HTMLElement, prop: 'opacity' | 'visibility' | 'transform' | 'width' | 'height' | 'pointerEvents', value: string) {
  let cache = written.get(el);
  if (!cache) written.set(el, (cache = {}));
  if (cache[prop] === value) return;
  cache[prop] = value;
  el.style[prop] = value;
}
