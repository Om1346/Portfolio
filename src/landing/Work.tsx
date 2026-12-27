import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { projects, type Project } from '../lib/content';
import { prefersReducedMotion, quality } from '../lib/device';

gsap.registerPlugin(ScrollTrigger);

const phone = typeof window !== 'undefined' && quality().mobile;

/** Reduced motion or the browser's data saver: show the still image only. */
const stillOnly = () => {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return (
    prefersReducedMotion() ||
    Boolean(saveData) ||
    (import.meta.env.DEV && new URLSearchParams(location.search).has('reduced'))
  );
};

/**
 * A still image with a muted looping clip on top. The clip is not requested until the card is actually
 * on screen, pauses when it leaves, and the image stays if the clip is missing, blocked or fails.
 */
function ProjectMedia({ project }: { project: Project }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [showVideo] = useState(() => Boolean(project.video) && !stillOnly());
  const size = phone ? '-sm' : '';
  const still = project.video ? `${project.video}${size}.webp` : project.image.replace(/\.webp$/, `${size}.webp`);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!el.src) el.src = `${project.video}${size}.mp4`;
          el.play().catch(() => {
            /* autoplay refused (e.g. low power mode): the image stays */
          });
        } else {
          el.pause();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [project.video, size]);

  return (
    <div className="grid aspect-video overflow-hidden bg-bg-2 *:col-start-1 *:row-start-1 *:size-full *:object-cover">
      <img src={still} alt={`${project.name} preview`} width={1280} height={720} loading="lazy" decoding="async" />
      {showVideo && (
        <video
          ref={video}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          className={`transition-opacity duration-500 ${playing ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  );
}

function ProjectTile({ project, wide = false }: { project: Project; wide?: boolean }) {
  return (
    <article
      data-tile
      className={`overflow-hidden rounded-[20px] border border-line bg-bg-2 ${
        wide ? 'md:col-span-2 md:grid md:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]' : 'flex flex-col'
      }`}
    >
      <ProjectMedia project={project} />
      <div className={`flex flex-1 flex-col items-start p-6 sm:p-8 ${wide ? 'md:justify-end' : ''}`}>
        <p className="text-sm text-muted">{project.label}</p>
        <h3 className="mt-2 text-2xl leading-tight font-semibold tracking-[-0.02em] sm:text-[28px]">{project.name}</h3>
        <p className="mt-3 max-w-[44ch] leading-relaxed text-ink/75">{project.summary}</p>
        {project.link && (
          <a
            href={project.link}
            target="_blank"
            rel="noreferrer"
            aria-label={`View live site: ${project.name}`}
            className="mt-6 inline-flex rounded-full border border-line px-5 py-3 text-[15px] font-medium whitespace-nowrap transition-colors hover:bg-white/5 active:scale-[0.98]"
          >
            View live site
          </a>
        )}
      </div>
    </article>
  );
}

/** Projects on the homepage: first and last run full width, the two in between share a row. */
export function Work() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-tile]').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 36,
          duration: 0.9,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        });
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} id="work" aria-labelledby="work-title">
      <div className="bg-bg">
        <div className="relative z-[1] mx-auto max-w-[1400px] px-5 py-20 sm:px-10 md:py-28">
          <h2 id="work-title" className="text-[clamp(2.2rem,5vw,4.2rem)] leading-none font-semibold tracking-[-0.04em]">
            My work
          </h2>
          <div className="mt-10 grid gap-5 md:mt-14 md:grid-cols-2 md:gap-6">
            {projects.map((p, i) => (
              <ProjectTile key={p.id} project={p} wide={i === 0 || i === projects.length - 1} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
