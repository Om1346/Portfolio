import gsap from 'gsap';
import { DOORS, type RoomId } from '../lib/content';
import { rig } from '../lib/rig';
import { goToRoom } from '../lib/store';

const setHover = (id: RoomId, on: boolean) =>
  gsap.to(rig.door[id], { hover: on ? 1 : 0, duration: on ? 0.5 : 0.7, ease: on ? 'power3.out' : 'power2.inOut' });

/**
 * Real buttons laid exactly over the 3D doors (positions are updated every frame by CameraRig),
 * so the doors work with mouse, touch, keyboard and screen readers.
 */
export function DoorOverlay({ disabled }: { disabled: boolean }) {
  return (
    <div
      ref={(el) => void (rig.overlayEl = el)}
      className="pointer-events-none fixed inset-0 z-20"
      style={{ opacity: 0, visibility: 'hidden' }}
    >
      <h2 className="absolute inset-x-0 top-[7dvh] text-center text-[clamp(1.6rem,3.2vw,2.6rem)] font-medium tracking-[-0.03em]">
        Pick a door.
      </h2>

      <nav aria-label="Doors">
        {DOORS.map((d) => (
          <button
            key={d.id}
            type="button"
            ref={(el) => void (rig.doorButtons[d.id] = el ?? undefined)}
            disabled={disabled}
            aria-label={`Open the door: ${d.label}`}
            onPointerEnter={() => setHover(d.id, true)}
            onPointerLeave={() => setHover(d.id, false)}
            onFocus={() => setHover(d.id, true)}
            onBlur={() => setHover(d.id, false)}
            onClick={() => goToRoom(d.id)}
            className="pointer-events-auto absolute top-0 left-0 cursor-pointer rounded-[2px] focus-visible:outline-offset-4"
          >
            <span className="absolute top-full left-1/2 mt-4 w-[150%] -translate-x-1/2 text-center text-[13px] leading-snug font-medium text-ink/90 sm:text-[15px]">
              {d.label}
            </span>
          </button>
        ))}
      </nav>

      <p className="absolute bottom-5 left-5 text-xs text-muted sm:left-10">© 2026 Om Amit Kasar</p>
    </div>
  );
}
