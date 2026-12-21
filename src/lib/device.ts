export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const isCoarsePointer = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

export function supportsWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Lighter rendering on phones and tablets. */
export const quality = () => {
  const mobile = isCoarsePointer() || window.innerWidth < 768;
  return {
    mobile,
    dpr: (mobile ? [1, 1.25] : [1, 1.75]) as [number, number],
    dust: mobile ? 220 : 480,
    woodRes: mobile ? 512 : 1024,
  };
};
