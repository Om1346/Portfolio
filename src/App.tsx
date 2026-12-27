import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Hero, BusinessAI, HowItWorks, About } from './landing/Landing';
import { Work } from './landing/Work';
import { LiquidMetalCursor } from './landing/LiquidMetalCursor';
import { Experience } from './scene/Experience';
import { DoorOverlay } from './ui/DoorOverlay';
import { RoomUI } from './ui/RoomUI';
import { FallbackDoors, FallbackRoom } from './fallback/Fallback';
import { prefersReducedMotion, supportsWebGL } from './lib/device';
import { flyIn, flyOut, rig, whenRoomReady } from './lib/rig';
import { getState, roomFromHash, setState, useAppState, type Mode } from './lib/store';

const scrollToHallEnd = () => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });

export default function App() {
  const webgl = useMemo(supportsWebGL, []);
  // Dev only: ?reduced previews the reduced-motion version without changing OS settings.
  const reduced = useMemo(
    () => prefersReducedMotion() || (import.meta.env.DEV && new URLSearchParams(location.search).has('reduced')),
    [],
  );
  const staticRooms = !webgl || reduced;
  const { mode, room } = useAppState();

  useLayoutEffect(() => setState({ staticRooms }), [staticRooms]);

  // All navigation goes through the URL hash, so door clicks, the Back button and direct links behave the same.
  useEffect(() => {
    const sync = () => {
      const target = roomFromHash();
      const s = getState();
      if (s.mode === 'flying-in' || s.mode === 'flying-out') return; // re-checked when the flight ends

      if (s.staticRooms) {
        setState({ room: target });
        return;
      }
      if (target && s.mode === 'landing') {
        if (starting) return;
        starting = true;
        if (rig.hallP < 0.99) scrollToHallEnd();
        setState({ room: target }); // mounts the room so its drone path exists before take-off
        whenRoomReady(target, () => {
          starting = false;
          flyIn(target, sync);
        });
      } else if (!target && s.mode === 'room') {
        flyOut(sync);
      } else if (target && s.mode === 'room' && target !== s.room) {
        flyOut(sync);
      }
    };
    let starting = false;
    window.addEventListener('hashchange', sync);
    // Direct link to a room: start from the doors, then fly in.
    const t = roomFromHash() ? setTimeout(sync, 500) : 0;
    return () => {
      clearTimeout(t);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  // Swap the page underneath the fixed 3D canvas at the exact moment the camera arrives,
  // so the change is invisible.
  const prevMode = useRef<Mode>(mode);
  useLayoutEffect(() => {
    const prev = prevMode.current;
    prevMode.current = mode;
    document.documentElement.classList.toggle('room-mode', mode === 'room' || mode === 'flying-out');
    if (mode === 'room' && prev === 'flying-in') window.scrollTo({ top: 0, behavior: 'instant' });
    if (mode === 'landing' && prev === 'flying-out') scrollToHallEnd();
  }, [mode]);

  // Static (reduced motion / no WebGL) rooms are normal pages.
  const prevRoom = useRef(room);
  useLayoutEffect(() => {
    if (!staticRooms) return;
    if (room) window.scrollTo({ top: 0, behavior: 'instant' });
    else if (prevRoom.current) document.getElementById('door-hall')?.scrollIntoView({ block: 'end' });
    prevRoom.current = room;
  }, [room, staticRooms]);

  if (staticRooms && room) {
    return (
      <>
        {webgl && <Experience reduced={reduced} />}
        <FallbackRoom room={room} />
      </>
    );
  }

  const inRoom = mode === 'room' || mode === 'flying-out';

  return (
    <>
      {webgl && <Experience reduced={reduced} />}

      {inRoom && room ? (
        <RoomUI room={room} interactive={mode === 'room'} />
      ) : (
        <>
          {mode === 'landing' && <LiquidMetalCursor disabled={reduced} />}
          <main>
            <Hero />
            <Work />
            <BusinessAI />
            <HowItWorks />
            <About />
            <section
              id="door-hall"
              ref={(el) => void (rig.hallEl = el)}
              aria-label="Three doors"
              className={webgl ? 'h-[210svh]' : ''}
            >
              {!webgl && <FallbackDoors />}
            </section>
          </main>
          {webgl && <DoorOverlay disabled={mode !== 'landing'} />}
        </>
      )}
    </>
  );
}
