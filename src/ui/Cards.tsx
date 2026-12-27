import { useState } from 'react';
import type { CardSpec } from '../lib/content';
import { quality } from '../lib/device';

/** Phones get 1040px copies of the project images: sharp at phone size, far less to decode. */
const phone = typeof window !== 'undefined' && quality().mobile;

/** HTML content of one floating card. Used inside the 3D rooms and in the plain fallback pages. */
export function CardBody({ card }: { card: CardSpec }) {
  if (card.kind === 'project') return <ProjectCard card={card} />;
  if (card.kind === 'contact') return <ContactCard card={card} />;
  return <TechCard card={card} />;
}

function TechCard({ card }: { card: Extract<CardSpec, { kind: 'tech' }> }) {
  return (
    <article className="glass-card p-8">
      <h3 className="text-[28px] leading-tight font-semibold tracking-[-0.02em]">{card.title}</h3>
      {card.text && <p className="mt-3 text-[17px] leading-relaxed text-ink/75">{card.text}</p>}
      {card.items && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {card.items.map((item) => (
            <li key={item} className="rounded-full border border-line bg-white/[0.04] px-3.5 py-1.5 text-[15px] text-ink/90">
              {item}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

function ProjectCard({ card }: { card: Extract<CardSpec, { kind: 'project' }> }) {
  const { project } = card;
  return (
    <article className="glass-card overflow-hidden">
      <img
        src={phone ? project.image.replace(/\.webp$/, '-sm.webp') : project.image}
        alt={`${project.name} preview`}
        decoding="async"
        width={1672}
        height={941}
        className="block aspect-[1672/941] w-full object-cover"
        draggable={false}
      />
      <div className="p-7">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-[26px] leading-tight font-semibold tracking-[-0.02em]">{project.name}</h3>
          <span className="shrink-0 text-sm text-muted">{project.label}</span>
        </div>
        <p className="mt-2 text-[16px] leading-relaxed text-ink/75">{project.summary}</p>
        {project.link && (
          <a
            href={project.link}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex rounded-full bg-ink px-5 py-2.5 text-[15px] font-medium text-bg transition-transform active:scale-[0.98]"
          >
            View live site
          </a>
        )}
      </div>
    </article>
  );
}

const ACTIONS: Record<string, string> = { whatsapp: 'Start a project', email: 'Send an email', phone: 'Call' };

function ContactCard({ card }: { card: Extract<CardSpec, { kind: 'contact' }> }) {
  const { channel } = card;
  const [copied, setCopied] = useState(false);
  const external = channel.href.startsWith('http');
  const action = ACTIONS[channel.id] ?? 'Open profile';
  const isNumber = channel.id === 'phone' || channel.id === 'whatsapp';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(channel.value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard unavailable: the value is still selectable */
    }
  };

  return (
    <article className="glass-card p-8">
      <h3 className="text-base text-muted">{channel.label}</h3>
      <p className={`mt-2 text-[clamp(1.35rem,6.4vw,30px)] leading-tight font-semibold select-text ${isNumber ? 'font-mono tracking-normal whitespace-nowrap' : 'tracking-[-0.02em] break-all'}`}>
        {channel.value}
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <a
          href={channel.href}
          {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
          className="rounded-full bg-ink px-5 py-2.5 text-[15px] font-medium text-bg transition-transform active:scale-[0.98]"
        >
          {action}
        </a>
        <button
          type="button"
          onClick={copy}
          className="rounded-full border border-line px-5 py-2.5 text-[15px] font-medium text-ink/90 transition-colors hover:bg-white/5"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </article>
  );
}
