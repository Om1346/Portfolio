import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '../lib/device';
import { home } from '../lib/content';

gsap.registerPlugin(ScrollTrigger);

const scrollToWork = () => {
  document.getElementById('work')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
};

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { headline, subtext, whatsapp } = home.hero;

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

        <div className="my-auto pt-12 pb-8">
          <h1 className="text-[min(9.4vw,2.6rem)] sm:text-[clamp(2.4rem,5.8vw,5.3rem)] leading-[1] font-semibold tracking-[-0.045em]">
            {headline.map((line, i) => (
              <span key={line} className="block overflow-hidden pb-[0.14em] not-last:-mb-[0.1em]">
                <span className={`block ${i > 0 ? 'text-muted' : ''}`} data-rise>
                  {line}{' '}
                </span>
              </span>
            ))}
          </h1>
          <p className="mt-6 max-w-[58ch] text-base leading-relaxed text-pretty text-ink/85 sm:text-lg md:text-xl" data-fade>
            {subtext}
          </p>
          <div className="mt-8 flex flex-wrap gap-3 sm:mt-10" data-fade>
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              className="inline-flex rounded-full bg-ink px-6 py-3.5 text-base font-medium whitespace-nowrap text-bg transition-transform duration-300 ease-out-expo hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]"
            >
              Start a project
            </a>
            <button
              type="button"
              onClick={scrollToWork}
              className="inline-flex cursor-pointer rounded-full border border-line px-6 py-3.5 text-base font-medium whitespace-nowrap transition-colors hover:bg-white/5 active:scale-[0.98]"
            >
              See my work
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The answer lights up word by word at reading pace, following the scroll both ways. */
export function BusinessAI() {
  const ref = useRef<HTMLElement>(null);
  const { title, text } = home.ai;

  useEffect(() => {
    if (prefersReducedMotion() || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '[data-word]',
        { opacity: 0.2 },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.12,
          scrollTrigger: { trigger: '[data-statement]', start: 'top 82%', end: 'bottom 55%', scrub: 0.6 },
        },
      );
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} aria-labelledby="ai-title">
      <div className="bg-bg">
        <div className="relative z-[1] mx-auto max-w-[1400px] px-5 py-20 sm:px-10 md:py-28">
          <h2
            id="ai-title"
            className="text-[clamp(2.2rem,5vw,4.2rem)] leading-[1.02] font-semibold tracking-[-0.04em] text-balance"
          >
            {title}
          </h2>
          <p
            data-statement
            className="mt-8 max-w-[36ch] text-[clamp(1.35rem,2.6vw,2.2rem)] leading-[1.3] font-medium tracking-[-0.02em] md:mt-10"
          >
            {text.split(' ').map((w, i) => (
              <span key={i} data-word>
                {w}{' '}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}

/** Each step lights up as it reaches reading height, so the order reads as a sequence. */
export function HowItWorks() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion() || !ref.current) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-step]').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0.2 },
          { opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 88%', end: 'top 58%', scrub: 0.6 } },
        );
      });
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} aria-labelledby="process-title">
      <div className="bg-bg">
        <div className="relative z-[1] mx-auto max-w-[1400px] px-5 py-20 sm:px-10 md:py-28">
          <h2 id="process-title" className="text-xl font-medium tracking-tight text-lamp">
            How it works
          </h2>
          <ol className="mt-10 grid gap-10 md:mt-14 md:gap-8">
            {home.process.map((s) => (
              <li
                key={s.title}
                data-step
                className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-baseline md:gap-12"
              >
                <h3 className="text-[clamp(2.6rem,7vw,6rem)] leading-none font-semibold tracking-[-0.045em]">{s.title}</h3>
                <p className="max-w-[56ch] text-lg leading-relaxed text-pretty text-ink/80">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function About() {
  const { lead, rest, text } = home.about;
  return (
    <section aria-labelledby="about-title">
      <div className="bg-bg">
        <div className="relative z-[1] mx-auto max-w-[1400px] px-5 py-20 sm:px-10 md:py-32">
          <div className="lg:ml-[33%]">
            <h2
              id="about-title"
              className="max-w-[20ch] text-[clamp(1.9rem,4.4vw,3.6rem)] leading-[1.08] font-medium tracking-[-0.03em]"
            >
              <span className="text-lamp">{lead}</span> {rest}
            </h2>
            <p className="mt-8 max-w-[54ch] text-lg leading-relaxed text-ink/80">{text}</p>
          </div>
        </div>
      </div>
      {/* Soft hand-off into the dark door hall below. */}
      <div aria-hidden="true" className="h-40 bg-gradient-to-b from-bg to-transparent" />
    </section>
  );
}
