import projectsJson from '../../content/projects.json';
import techJson from '../../content/tech.json';
import contactJson from '../../content/contact.json';
import homeJson from '../../content/home.json';

export type RoomId = 'tech' | 'projects' | 'contact';

export interface Project {
  id: string;
  name: string;
  label: string;
  summary: string;
  image: string;
  /** Base path of a clip in /public/videos, or null for image only. */
  video: string | null;
  /** null hides the "View live site" button. */
  link: string | null;
}

export interface ContactChannel {
  id: string;
  label: string;
  value: string | null;
  href: string | null;
}

export const projects = projectsJson.projects as Project[];

export const home = homeJson;

export const tech = techJson;

/** Channels without a value (e.g. LinkedIn before Om adds it) stay hidden. */
export const contactChannels = (contactJson.channels as ContactChannel[]).filter(
  (c): c is ContactChannel & { value: string; href: string } => Boolean(c.value && c.href),
);

export const DOORS: { id: RoomId; label: string; title: string }[] = [
  { id: 'tech', label: 'My tech knowledge', title: 'Tech knowledge' },
  { id: 'projects', label: 'My work', title: 'My work' },
  { id: 'contact', label: 'My contact information', title: 'Contact' },
];

/** One entry per floating card, in the order the drone visits them. */
export type CardSpec =
  | { kind: 'tech'; key: string; title: string; text?: string; items?: string[] }
  | { kind: 'project'; key: string; project: Project }
  | { kind: 'contact'; key: string; channel: ContactChannel & { value: string; href: string } };

export function cardsFor(room: RoomId): CardSpec[] {
  if (room === 'tech') {
    const groups = tech.aiml.groups;
    return [
      {
        kind: 'tech',
        key: 'focus',
        title: 'Current focus',
        text: 'Animated frontend development and creative frontend engineering.',
        items: ['Modern UI/UX', 'GSAP', 'Interactive web experiences'],
      },
      { kind: 'tech', key: 'vibe', title: 'Vibe coding', text: tech.vibeCoding.summary },
      {
        kind: 'tech',
        key: 'ml',
        title: 'Machine learning',
        text: 'The foundations, and the frameworks I build with.',
        items: [...groups[0].items, ...groups[1].items],
      },
      {
        kind: 'tech',
        key: 'rag',
        title: 'Retrieval-Augmented Generation',
        text: 'From a first RAG pipeline to advanced techniques and measuring how well it answers.',
        items: groups[2].items,
      },
      {
        kind: 'tech',
        key: 'llm',
        title: 'LLM systems and agents',
        text: tech.approach,
        items: [...groups[3].items, ...groups[4].items],
      },
    ];
  }
  if (room === 'projects') {
    return projects.map((p) => ({ kind: 'project' as const, key: p.id, project: p }));
  }
  return contactChannels.map((c) => ({ kind: 'contact' as const, key: c.id, channel: c }));
}
