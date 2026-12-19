import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { makeRadialTexture } from './textures';

/**
 * Faint dust motes in the air. Static points still drift past as the camera moves,
 * which is what sells the sense of flying through the dark rooms.
 */
export function Dust({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (Math.random() - 0.5) * 11;
      p[i * 3 + 1] = Math.random() * 4.2 - 0.6;
      p[i * 3 + 2] = 6 - Math.random() * 30;
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, [count]);
  const tex = useMemo(() => makeRadialTexture(32, 1.6), []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.elapsedTime;
    ref.current.position.y = Math.sin(t * 0.12) * 0.12;
    ref.current.position.x = Math.sin(t * 0.07) * 0.08;
  });

  return (
    <points ref={ref} geometry={geo}>
      <pointsMaterial
        map={tex}
        color="#f5d6ae"
        size={0.028}
        sizeAttenuation
        transparent
        opacity={0.55}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
