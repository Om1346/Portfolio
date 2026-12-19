import { useSyncExternalStore } from 'react';
import type { RoomId } from './content';

/**
 * React-visible app state. Changes rarely (only at transitions), so React re-renders are cheap.
 * Per-frame values (camera, scroll progress) live in `rig.ts` instead.
 */
export type Mode = 'landing' | 'flying-in' | 'room' | 'flying-out';

interface State {
  mode: Mode;
  room: RoomId | null;
  /** Reduced-motion or no-WebGL: rooms are plain HTML pages, no flight. */
  staticRooms: boolean;
}

let state: State = { mode: 'landing', room: null, staticRooms: false };
const listeners = new Set<() => void>();

export const getState = () => state;

export function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function useAppState() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

const ROOMS: RoomId[] = ['tech', 'projects', 'contact'];

/** Rooms use '#/tech' style hashes so the browser Back button and direct links work. */
export function roomFromHash(): RoomId | null {
  const h = window.location.hash.replace(/^#\/?/, '');
  return (ROOMS as string[]).includes(h) ? (h as RoomId) : null;
}

const notifyHash = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

export function goToRoom(room: RoomId) {
  history.pushState({ fromDoors: true }, '', `#/${room}`);
  notifyHash();
}

export function goToDoors() {
  // If we arrived at this room from the doors, step back in history so Back/Forward stay natural.
  if (history.state?.fromDoors) {
    history.back(); // fires hashchange by itself
  } else {
    history.pushState(null, '', window.location.pathname + window.location.search);
    notifyHash();
  }
}
