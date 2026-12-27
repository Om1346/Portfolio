import { useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FOV } from '../lib/layout';
import { quality } from '../lib/device';
import { rig } from '../lib/rig';
import { useAppState } from '../lib/store';
import { Hall } from './Hall';
import { Room } from './Room';
import { Dust } from './Dust';
import { CameraRig, setStyle } from './CameraRig';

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

/**
 * Phones: draw a frame only when something changes (scroll, touch, resize, a running GSAP tween such as
 * a door opening or the drone flight). CameraRig asks for more frames while the camera is still settling.
 * A still screen then costs nothing, which keeps scrolling smooth and the phone cool.
 */
function RenderOnDemand() {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const kick = () => invalidate();
    const opts = { passive: true } as const;
    window.addEventListener('scroll', kick, opts);
    window.addEventListener('resize', kick, opts);
    window.addEventListener('touchmove', kick, opts);
    window.addEventListener('pointerdown', kick, opts);
    const tick = () => {
      if (gsap.globalTimeline.getChildren(true, true, false).some((t) => t.isActive())) invalidate();
    };
    gsap.ticker.add(tick);
    invalidate();
    return () => {
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      window.removeEventListener('touchmove', kick);
      window.removeEventListener('pointerdown', kick);
      gsap.ticker.remove(tick);
    };
  }, [invalidate]);
  return null;
}

export function Experience({ reduced }: { reduced: boolean }) {
  const { mode, room, staticRooms } = useAppState();
  const q = useMemo(quality, []);

  // Only render while the door hall is near the screen, or while inside the 3D experience.
  const [hallNear, setHallNear] = useState(false);
  useEffect(() => {
    const el = rig.hallEl;
    if (!el) {
      setHallNear(false);
      return;
    }
    const io = new IntersectionObserver(([e]) => setHallNear(e.isIntersecting), { rootMargin: '60% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [mode, room]); // static rooms replace the page, so the hall element is new after coming back
  const active = mode !== 'landing' || hallNear;
  const showRoom = room && !staticRooms;

  // Rendering stops away from the hall, so a fast jump up the page could leave the door labels showing.
  useEffect(() => {
    if (!active && rig.overlayEl) {
      setStyle(rig.overlayEl, 'opacity', '0');
      setStyle(rig.overlayEl, 'visibility', 'hidden');
    }
  }, [active]);

  return (
    <div
      className="fixed inset-0"
      style={{ zIndex: mode === 'landing' ? -1 : 0, visibility: staticRooms && room ? 'hidden' : 'visible' }}
    >
      <Canvas
        frameloop={!active ? 'never' : q.mobile ? 'demand' : 'always'}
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
        {q.mobile && <RenderOnDemand />}
        <CameraRig reduced={reduced} />
        <Hall />
        <Dust count={q.dust} />
        {showRoom && <Room room={room} />}
      </Canvas>
    </div>
  );
}
