import { useEffect, useRef } from 'react';
import { rig } from '../lib/rig';
import { isCoarsePointer } from '../lib/device';

/**
 * Liquid-metal cursor trail (landing page only).
 * v1 drew blobs on a 2D canvas and ran an SVG blur + lighting filter over the whole screen every frame.
 * This version computes the merged blobs and their chrome shading in one small fragment shader,
 * sits below the page text, and stops drawing when the trail has faded.
 */
const MAX = 40;

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec3 uPts[${MAX}];
uniform int uCount;
uniform float uFade;
uniform float uScale;
out vec4 outColor;

vec3 env(vec3 r) {
  // Studio-style surroundings: bright soft sky, a soft dark horizon, a dim floor,
  // and warm lamplight (the doors' colour) glinting from below-right.
  float y = r.y;
  vec3 sky = mix(vec3(0.55), vec3(1.0), smoothstep(0.05, 0.9, y));
  vec3 flo = mix(vec3(0.20, 0.185, 0.17), vec3(0.07, 0.065, 0.06), smoothstep(-0.05, -0.8, y));
  vec3 c = mix(flo, sky, smoothstep(-0.06, 0.06, y));
  c *= 1.0 - 0.55 * exp(-pow((y - 0.0) / 0.07, 2.0));
  float lamp = pow(max(dot(r, normalize(vec3(0.6, -0.5, 0.62))), 0.0), 14.0);
  c += vec3(0.94, 0.70, 0.41) * lamp * 1.2;
  return c;
}

void main() {
  vec2 p = gl_FragCoord.xy;
  // Compact-support metaballs: each drop only pulls within its own radius,
  // so a long fast stroke stays a slim trail instead of one giant blob.
  float f = 0.0;
  vec2 g = vec2(0.0);
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= uCount) break;
    vec3 b = uPts[i];
    vec2 d = p - b.xy;
    float R2 = b.z * b.z;
    float q = dot(d, d) / R2;
    if (q < 1.0) {
      float k = 1.0 - q;
      f += k * k * k;
      g += -6.0 * k * k * d / R2;
    }
  }
  const float T = 0.3;
  float edge = fwidth(f);
  float alpha = smoothstep(T - edge, T + edge, f);
  if (alpha <= 0.0) { outColor = vec4(0.0); return; }

  vec3 n = normalize(vec3(-g * 22.0 * uScale, 1.0));
  vec3 view = normalize(vec3(0.0, 0.32, -1.0));
  vec3 r = reflect(view, n);
  vec3 col = env(r) * vec3(0.93, 0.94, 0.96);
  float rim = pow(1.0 - n.z, 1.6);
  col *= 1.0 - rim * 0.55;
  float spec = pow(max(dot(r, normalize(vec3(-0.35, 0.8, 0.5))), 0.0), 60.0);
  col += spec * 0.8;

  float a = alpha * uFade;
  outColor = vec4(col * a, a);
}`;

interface Blob {
  x: number;
  y: number;
  r0: number;
  life: number;
}

export function LiquidMetalCursor({ disabled }: { disabled?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (disabled || !ref.current) return;
    // A fresh canvas per mount: a canvas whose context was released can't be reused.
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    ref.current.appendChild(canvas);
    const wrap = ref.current;
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl) {
      wrap.removeChild(canvas);
      return;
    }

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uPts = gl.getUniformLocation(prog, 'uPts');
    const uCount = gl.getUniformLocation(prog, 'uCount');
    const uFade = gl.getUniformLocation(prog, 'uFade');
    const uScale = gl.getUniformLocation(prog, 'uScale');
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    let dpr = 1;
    const resize = () => {
      // Touch screens: render at 1x. The blobs are soft chrome, extra pixels buy little and cost a lot.
      dpr = Math.min(window.devicePixelRatio || 1, isCoarsePointer() ? 1 : 1.5);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uScale, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const blobs: Blob[] = [];
    let last: { x: number; y: number } | null = null;
    let lastReal = 0;

    const spawn = (x: number, y: number, speed: number) => {
      if (blobs.length >= MAX) blobs.shift();
      blobs.push({ x, y, r0: Math.min(34 + speed * 0.5, 58), life: 1 });
    };

    const move = (x: number, y: number) => {
      if (!last) {
        last = { x, y };
        spawn(x, y, 0);
        return;
      }
      const dx = x - last.x;
      const dy = y - last.y;
      const dist = Math.hypot(dx, dy);
      const step = 9;
      const n = Math.floor(dist / step);
      for (let i = 1; i <= n; i++) spawn(last.x + (dx * i) / n, last.y + (dy * i) / n, dist);
      if (n > 0) last = { x, y };
    };

    const onPointer = (e: PointerEvent) => {
      lastReal = performance.now();
      move(e.clientX, e.clientY);
    };
    const onLeave = () => {
      last = null;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    const pts = new Float32Array(MAX * 3);
    let prev = performance.now();
    let raf = 0;
    let drewLast = false;
    let idleT = 0;
    let lastOpacity = '';

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - prev) / 1000, 0.05);
      prev = now;

      // Fade out as the door hall arrives on screen.
      let fade = 1;
      if (rig.hallEl) {
        const top = rig.hallEl.getBoundingClientRect().top;
        const h = window.innerHeight;
        fade = Math.min(1, Math.max(0, (top - h * 0.25) / (h * 0.5)));
      }
      const op = fade.toFixed(2);
      if (op !== lastOpacity) canvas.style.opacity = lastOpacity = op;

      // With no real pointer for a while (or on touch screens before a tap), a slow ghost pointer
      // drifts across the hero so the effect is visible without needing a mouse.
      if (fade > 0.5 && now - lastReal > 2600 && window.scrollY < window.innerHeight * 0.6) {
        idleT += dt * 0.55;
        const w = window.innerWidth;
        const hh = window.innerHeight;
        const x = w * (0.68 + 0.2 * Math.sin(idleT * 1.3));
        const y = hh * (0.5 + 0.24 * Math.sin(idleT * 2.1 + 1.2));
        move(x, y);
      } else if (now - lastReal <= 2600) {
        idleT = 0;
      }

      for (let i = blobs.length - 1; i >= 0; i--) {
        blobs[i].life -= dt / 1.05;
        if (blobs[i].life <= 0) blobs.splice(i, 1);
      }

      if (blobs.length === 0 || fade === 0) {
        if (drewLast) {
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
          drewLast = false;
        }
        return;
      }

      const H = window.innerHeight;
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      blobs.forEach((b, i) => {
        const l = b.life;
        const grow = Math.min(1, (1 - l) * 6 + 0.35); // swell quickly, then...
        const shrink = Math.pow(l, 0.55); // ...pull in like a drying bead
        const px = b.x * dpr;
        const py = (H - b.y) * dpr;
        const r = b.r0 * grow * shrink * dpr;
        pts[i * 3] = px;
        pts[i * 3 + 1] = py;
        pts[i * 3 + 2] = r;
        x0 = Math.min(x0, px - r);
        x1 = Math.max(x1, px + r);
        y0 = Math.min(y0, py - r);
        y1 = Math.max(y1, py + r);
      });
      gl.uniform3fv(uPts, pts);
      gl.uniform1i(uCount, blobs.length);
      gl.uniform1f(uFade, 1);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      // Only shade the pixels the blobs can reach (plus a little for the antialiased rim),
      // instead of every pixel on the screen.
      const pad = 4;
      const sx = Math.max(0, Math.floor(x0 - pad));
      const sy = Math.max(0, Math.floor(y0 - pad));
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(sx, sy, Math.max(0, Math.ceil(x1 + pad) - sx), Math.max(0, Math.ceil(y1 + pad) - sy));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST);
      drewLast = true;
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('pointerleave', onLeave);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      wrap.removeChild(canvas);
    };
  }, [disabled]);

  if (disabled) return null;
  return (
    <div ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0" style={{ zIndex: 0 }} />
  );
}
