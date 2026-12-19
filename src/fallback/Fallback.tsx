import { DOORS, cardsFor, type RoomId } from '../lib/content';
import { goToDoors, goToRoom } from '../lib/store';
import { CardBody } from '../ui/Cards';

/**
 * Plain-HTML versions of the experience, used when the visitor prefers reduced motion
 * or the device cannot run WebGL. Same content, no 3D.
 */
export function FallbackRoom({ room }: { room: RoomId }) {
  const door = DOORS.find((d) => d.id === room)!;
  const cards = cardsFor(room);
  const ongoing = cards.filter((c) => c.kind === 'project' && c.status === 'Ongoing');
  const groups = ongoing.length
    ? [
        { title: null, cards: cards.filter((c) => !ongoing.includes(c)) },
        { title: 'Ongoing Stuff', cards: ongoing },
      ]
    : [{ title: null, cards }];
  return (
    <main className="mx-auto min-h-[100dvh] max-w-[1400px] px-5 pt-6 pb-24 sm:px-10">
      <button
        type="button"
        onClick={goToDoors}
        className="inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-medium hover:bg-white/5"
      >
        Back to the doors
      </button>
      <h1 className="mt-14 text-[clamp(2.2rem,6vw,4.5rem)] leading-none font-semibold tracking-[-0.04em]">{door.label}</h1>
      {groups.map((g) => (
        <section key={g.title ?? 'all'} className="mt-14">
          {g.title && <h2 className="mb-6 text-[clamp(1.5rem,3vw,2.2rem)] font-semibold tracking-[-0.03em]">{g.title}</h2>}
          <div className="grid gap-6 md:grid-cols-2 [&_.glass-card]:w-full">
            {g.cards.map((c) => (
              <CardBody key={c.key} card={c} />
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

/** CSS doors for devices without WebGL. */
export function FallbackDoors() {
  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-[1100px] flex-col justify-center px-5 py-20">
      <h2 className="text-center text-[clamp(1.6rem,3.2vw,2.6rem)] font-medium tracking-[-0.03em]">Pick a door.</h2>
      <nav aria-label="Doors" className="mt-14 grid grid-cols-3 gap-4 sm:gap-10">
        {DOORS.map((d) => (
          <button key={d.id} type="button" onClick={() => goToRoom(d.id)} className="group flex flex-col items-center gap-4">
            <span className="relative aspect-[1/2.1] w-full max-w-[220px] rounded-[3px] border-[6px] border-[#3a2616] bg-gradient-to-b from-[#7a4f2e] to-[#4a2d18] shadow-[0_10px_40px_-10px_rgb(240_178_104_/_0.35)] transition-transform duration-500 group-hover:-translate-y-1">
              <span className="absolute inset-x-[14%] top-[8%] h-[38%] rounded-sm border border-black/25" />
              <span className="absolute inset-x-[14%] bottom-[10%] h-[30%] rounded-sm border border-black/25" />
              <span className="absolute top-1/2 right-[12%] size-2.5 rounded-full bg-[#c39a52]" />
            </span>
            <span className="text-center text-sm font-medium sm:text-base">{d.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
