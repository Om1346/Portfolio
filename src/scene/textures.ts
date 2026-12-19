import * as THREE from 'three';

/* Small seeded value-noise, enough for wood grain. */
function makeNoise(seed: number) {
  const perm = new Uint8Array(512);
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const grad = (h: number) => (h / 255) * 2 - 1;
  const fade = (t: number) => t * t * (3 - 2 * t);
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const a = grad(perm[perm[xi] + yi]);
    const b = grad(perm[perm[xi + 1] + yi]);
    const c = grad(perm[perm[xi] + yi + 1]);
    const d = grad(perm[perm[xi + 1] + yi + 1]);
    const u = fade(xf);
    const v = fade(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return (x: number, y: number, oct = 4) => {
    let sum = 0;
    let amp = 0.5;
    let f = 1;
    for (let i = 0; i < oct; i++) {
      sum += amp * noise(x * f, y * f);
      amp *= 0.5;
      f *= 2;
    }
    return sum;
  };
}

interface WoodOpts {
  width: number;
  height: number;
  seed?: number;
  light: [number, number, number];
  dark: [number, number, number];
}

/**
 * Procedural wood grain (no downloaded texture). Grain runs vertically.
 * Returns a colour map; the same canvas doubles as a bump map for the grain relief.
 */
export function makeWoodTexture({ width, height, seed = 7, light, dark }: WoodOpts) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(width, height);
  const fbm = makeNoise(seed);
  const fbm2 = makeNoise(seed + 13);
  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      // Long flowing rings, distorted by low-frequency noise.
      const g = u * 16 + fbm(u * 1.6, v * 0.9, 3) * 1.1 + v * 0.2;
      const ring = 0.5 + 0.5 * Math.sin(g * Math.PI * 2);
      const late = Math.pow(ring, 4);
      // Fine fibres along the grain, plus broad colour variation between boards.
      const fibre = fbm2(u * 220, v * 2.5, 2) * 0.5 + 0.5;
      const pores = fbm2(u * 520, v * 26, 1) * 0.5 + 0.5;
      const broad = fbm(u * 3 + 10, v * 1.2, 2) * 0.5 + 0.5;
      const t = Math.min(1, Math.max(0, late * 0.32 + fibre * 0.38 + pores * 0.1 + broad * 0.3 - 0.08));
      const i = (y * width + x) * 4;
      img.data[i] = light[0] + (dark[0] - light[0]) * t;
      img.data[i + 1] = light[1] + (dark[1] - light[1]) * t;
      img.data[i + 2] = light[2] + (dark[2] - light[2]) * t;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  const bump = new THREE.CanvasTexture(canvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}

/** Soft radial falloff, used for glows, light spill and dust sprites. */
export function makeRadialTexture(size = 128, falloff = 2.2) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size - 0.5;
      const dy = (y + 0.5) / size - 0.5;
      const d = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 2);
      const a = Math.pow(1 - d, falloff);
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/** Brass plaque with engraved label. Drawn after the web font has loaded. */
export function makePlaqueTexture(label: string) {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#c9a160');
  g.addColorStop(0.45, '#e8c98f');
  g.addColorStop(0.55, '#d2ab6b');
  g.addColorStop(1, '#a37b3f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // Brushed lines.
  ctx.globalAlpha = 0.07;
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = i % 2 ? '#fff' : '#000';
    ctx.fillRect(0, Math.random() * h, w, 1);
  }
  ctx.globalAlpha = 1;
  // Inset border.
  ctx.strokeStyle = 'rgba(60,38,12,0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  // Engraved text: dark fill with a light lower edge.
  let size = 96;
  do {
    ctx.font = `600 ${size}px "Geist Variable", system-ui, sans-serif`;
    size -= 4;
  } while (ctx.measureText(label).width > w - 130 && size > 40);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,240,210,0.55)';
  ctx.fillText(label, w / 2, h / 2 + 4);
  ctx.fillStyle = '#3a2610';
  ctx.fillText(label, w / 2, h / 2);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
