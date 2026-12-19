import { useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FOV } from '../lib/layout';
import { quality } from '../lib/device';
import { rig } from '../lib/rig';
import { useAppState } from '../lib/store';
import { Hall } from './Hall';
import { Room } from './Room';
import { Dust } from './Dust';
import { CameraRig } from './CameraRig';

const BG = '#0b0908';

/** Soft procedural reflections for the brass and varnished wood (nothing downloaded). */
function Environment() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.32;
    return () => {
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

export function Experience({ reduced }: { reduced: boolean }) {
  const { mode, room, staticRooms } = useAppState();
  const q = useMemo(quality, []);

  // Only render while the door hall is near the screen, or while inside the 3D experience.
  const [hallNear, setHallNear] = useState(false);
  useEffect(() => {
    const el = rig.hallEl;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHallNear(e.isIntersecting), { rootMargin: '60% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [mode]);
  const active = mode !== 'landing' || hallNear;
  const showRoom = room && !staticRooms;

  return (
    <div
      className="fixed inset-0"
      style={{ zIndex: mode === 'landing' ? -1 : 0, visibility: staticRooms && room ? 'hidden' : 'visible' }}
    >
      <Canvas
        frameloop={active ? 'always' : 'never'}
        dpr={q.dpr}
        camera={{ fov: FOV, near: 0.05, far: 60, position: [0, 2.5, 12] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl, scene }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          gl.domElement.style.touchAction = 'pan-y';
          gl.domElement.setAttribute('aria-hidden', 'true');
          scene.background = new THREE.Color(BG);
          scene.fog = new THREE.FogExp2(BG, 0.05);
        }}
      >
        <Environment />
        <CameraRig reduced={reduced} />
        <Hall />
        <Dust count={q.dust} />
        {showRoom && <Room room={room} />}
      </Canvas>
    </div>
  );
}
