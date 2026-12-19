import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/device';
import { tech } from '../lib/content';

gsap.registerPlugin(ScrollTrigger);

const scrollToDoors = () => {
  document.getElementById('door-hall')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'end' });
};

export function Hero() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-rise]', {
        yPercent: 110,
        duration: 1.1,
        ease: 'expo.out',
        stagger: 0.08,
        delay: 0.15,
      });
      gsap.from('[data-fade]', { opacity: 0, y: 14, duration: 0.9, ease: 'power3.out', stagger: 0.08, delay: 0.55 });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} className="bg-bg">
      <div className="relative z-[1] mx-auto flex min-h-[100dvh] max-w-[1400px] flex-col px-5 pt-6 pb-10 sm:px-10 md:pt-8">
        <header className="flex items-center justify-between text-sm" data-fade>
          <span className="font-medium tracking-tight">Om Amit Kasar</span>
          <a
            href="https://github.com/Om1346"
            target="_blank"
            rel="noreferrer"
            className="text-muted transition-colors hover:text-ink"
          >
            GitHub
          </a>
        </header>

        <div className="my-auto pt-16 pb-8">
          <h1 className="text-[clamp(3.2rem,11vw,10rem)] leading-[0.92] font-semibold tracking-[-0.045em]">
            <span className="block overflow-hidden pb-[0.06em]">
              <span className="block" data-rise>Om Amit</span>
            </span>
            <span className="block overflow-hidden pb-[0.06em]">
              <span className="block text-muted" data-rise>Kasar</span>
            </span>
          </h1>
          <p className="mt-8 max-w-[34ch] text-lg leading-relaxed text-ink/85 sm:text-xl" data-fade>
            18-year-old student, programmer and AI/ML developer. I build animated web experiences and practical AI products.
          </p>
          <div className="mt-10" data-fade>
            <button
              type="button"
              onClick={scrollToDoors}
              className="group inline-flex items-center gap-3 rounded-full bg-ink py-3 pr-3 pl-6 text-base font-medium text-bg transition-transform duration-300 ease-out-expo hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
            >
              Pick a door
              <span className="grid size-8 place-items-center rounded-full bg-bg text-lamp transition-transform duration-500 ease-out-expo group-hover:translate-y-0.5">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M12 4v16m0 0-6-6m6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Focus() {
  return (
    <section>
      <div className="bg-bg">
      <div className="relative z-[1] mx-auto max-w-[1400px] px-5 py-28 sm:px-10 md:py-40">
        <p className="max-w-[22ch] text-[clamp(1.9rem,4.4vw,3.6rem)] leading-[1.08] font-medium tracking-[-0.03em]">
          Right now I'm focused on <span className="text-lamp">animated frontends</span>: GSAP, interactive web
          experiences and creative UI.
        </p>

        <div className="mt-20 grid gap-12 md:mt-28 md:grid-cols-[1fr_1fr] md:gap-20 lg:ml-[33%]">
          <div>
            <h2 className="text-xl font-medium tracking-tight">Vibe coding</h2>
            <p className="mt-3 max-w-[48ch] leading-relaxed text-muted">{tech.vibeCoding.summary}</p>
          </div>
          <div>
            <h2 className="text-xl font-medium tracking-tight">AI and machine learning</h2>
            <p className="mt-3 max-w-[48ch] leading-relaxed text-muted">
              ML, deep learning and NLP with TensorFlow and PyTorch. RAG, LLM pipelines and AI agents. Learned by
              building, not only by reading.
            </p>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}

/**
 * Why vibe coding: the statement lights up word by word as it scrolls through the viewport
 * (reading pace, scrubbed so it follows the visitor both ways), then the reasons follow.
 */
export function WhyVibeCoding() {
  const ref = useRef<HTMLElement>(null);
  const why = tech.whyVibeCoding;
  const words = why.statement.split(' ');

  useEffect(() => {
    if (prefersReducedMotion() || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-word]',
        { opacity: 0.16 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.12,
          scrollTrigger: { trigger: '[data-statement]', start: 'top 78%', end: 'bottom 42%', scrub: 0.6 },
        },
      );
      gsap.utils.toArray<HTMLElement>('[data-reason]').forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 28,
          duration: 0.9,
          ease: 'expo.out',
          scrollTrigger: { trigger: el, start: 'top 86%', once: true },
        });
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} aria-labelledby="why-title">
      <div className="bg-bg">
        <div className="relative z-[1] mx-auto max-w-[1400px] px-5 pt-8 pb-28 sm:px-10 md:pb-40">
          <div className="border-t border-line pt-16 md:pt-24">
            <h2 id="why-title" className="text-base font-medium text-lamp">
              {why.title}
            </h2>
            <p
              data-statement
              className="mt-8 max-w-[30ch] text-[clamp(1.7rem,3.8vw,3.2rem)] leading-[1.12] font-medium tracking-[-0.03em]"
            >
              {words.map((w, i) => (
                <span key={i} data-word>
                  {w}{' '}
                </span>
              ))}
            </p>
          </div>

          <ul className="mt-20 divide-y divide-line border-y border-line md:mt-28 lg:ml-[33%]">
            {why.reasons.map((r) => (
              <li key={r.title} data-reason className="grid gap-3 py-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-12 md:py-10">
                <h3 className="text-xl font-medium tracking-tight">{r.title}</h3>
                <p className="max-w-[48ch] leading-relaxed text-muted">{r.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* Soft hand-off into the dark door hall below. */}
      <div aria-hidden="true" className="h-40 bg-gradient-to-b from-bg to-transparent" />
    </section>
  );
}
