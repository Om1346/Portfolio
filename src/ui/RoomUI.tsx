import { DOORS, cardsFor, type RoomId } from '../lib/content';
import { useLayoutEffect, useRef } from 'react';
import { rig } from '../lib/rig';
import { roomBlock } from '../scene/CameraRig';
import { goToDoors } from '../lib/store';

const Arrow = ({ dir }: { dir: 'up' | 'down' | 'left' }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d={dir === 'left' ? 'M20 12H4m0 0 6-6m-6 6 6 6' : dir === 'up' ? 'M12 20V4m0 0-6 6m6-6 6 6' : 'M12 4v16m0 0-6-6m6 6 6-6'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const step = (dir: 1 | -1, n: number) => {
  const k = Math.min(n - 1, Math.max(0, rig.settledCard + dir));
  rig.settledCard = k;
  rig.autoScrollUntil = performance.now() + 1200;
  window.scrollTo({ top: k * roomBlock(), behavior: 'smooth' });
};

/**
 * Room controls plus the invisible scroll track: one screen of scroll per card.
 * CameraRig settles the scroll on a card after each gesture.
 */
export function RoomUI({ room, interactive }: { room: RoomId; interactive: boolean }) {
  const n = cardsFor(room).length;
  const title = DOORS.find((d) => d.id === room)!.label;
  const block = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = block.current;
    if (!el) return;
    const measure = () => void (rig.blockH = el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      ro.disconnect();
      rig.blockH = 0;
    };
  }, []);

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-4 pt-4 sm:px-8 sm:pt-6">
        <button
          type="button"
          onClick={goToDoors}
          disabled={!interactive}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-line bg-bg/60 px-4 py-2.5 text-sm font-medium backdrop-blur-md transition-colors hover:bg-white/10 disabled:opacity-50"
        >
          <Arrow dir="left" />
          Back to the doors
        </button>
        <h1 className="hidden text-sm text-muted sm:block">{title}</h1>
        <span ref={(el) => void (rig.counterEl = el)} className="font-mono text-sm text-muted tabular-nums" aria-hidden="true">
          1 / {n}
        </span>
      </div>

      <div className="pointer-events-none fixed right-4 bottom-5 z-20 flex flex-col gap-2 sm:right-8 sm:bottom-8">
        <button
          type="button"
          aria-label="Previous card"
          onClick={() => step(-1, n)}
          className="pointer-events-auto grid size-11 place-items-center rounded-full border border-line bg-bg/60 backdrop-blur-md transition-colors hover:bg-white/10"
        >
          <Arrow dir="up" />
        </button>
        <button
          type="button"
          aria-label="Next card"
          onClick={() => step(1, n)}
          className="pointer-events-auto grid size-11 place-items-center rounded-full border border-line bg-bg/60 backdrop-blur-md transition-colors hover:bg-white/10"
        >
          <Arrow dir="down" />
        </button>
      </div>

      <div aria-hidden="true">
        {Array.from({ length: n }, (_, i) => (
          // svh: the small viewport height stays fixed while a phone's address bar slides in and out,
          // so card positions don't shift mid-scroll.
          <div key={i} ref={i === 0 ? block : undefined} className="h-[100svh]" />
        ))}
      </div>
    </>
  );
}
