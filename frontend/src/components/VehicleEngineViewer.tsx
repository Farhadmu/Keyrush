'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { VehicleFactory, VehicleCustomizationConfig } from '../game/three/VehicleFactory';
import { ExhaustSmokeSystem, createStudioEnvMap } from '../game/three/ExhaustSmokeSystem';
import { RotateCw, Wind, Sparkles } from 'lucide-react';

interface VehicleEngineViewerProps {
  carId: string;
  finish?: VehicleCustomizationConfig['finish'];
}

/**
 * Interactive 360-degree Three.js Vehicle Engine Inspector for the Architect Showcase.
 * Renders a live procedural hypercar/SUV mesh with rotating wheels and real ExhaustSmokeSystem plumes.
 */
export default function VehicleEngineViewer({
  carId,
  finish = 'metallic',
}: VehicleEngineViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webGlOk, setWebGlOk] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [smokeOn, setSmokeOn] = useState(true);
  const [nitroOn, setNitroOn] = useState(false);

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const smokeOnRef = useRef(smokeOn);
  smokeOnRef.current = smokeOn;
  const nitroOnRef = useRef(nitroOn);
  nitroOnRef.current = nitroOn;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebGlOk(false);
      return;
    }

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 260);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envMap = createStudioEnvMap(renderer);
    if (envMap) {
      scene.environment = envMap;
    }

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(4.8, 2.2, 5.2);
    camera.lookAt(0, 0.65, 0);

    // Studio Lighting Rig
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.9));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(6, 9, 6);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-7, 4, -5);
    scene.add(rimLight);

    // Pedestal Turntable Ring
    const stageGroup = new THREE.Group();
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.45, 0.18, 64),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.7 }),
    );
    baseDisc.position.y = -0.09;
    baseDisc.receiveShadow = true;
    stageGroup.add(baseDisc);

    const neonRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.22, 0.035, 16, 80),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    );
    neonRing.rotation.x = Math.PI / 2;
    neonRing.position.y = 0.01;
    stageGroup.add(neonRing);
    scene.add(stageGroup);

    // Procedural Vehicle Mesh from KEYRUSH VehicleFactory
    const vehicle = VehicleFactory.createVehicle(carId, { finish, underglow: true });
    scene.add(vehicle);

    const smokeSystem = new ExhaustSmokeSystem(70);
    scene.add(smokeSystem.group);

    // Pointer Drag 360 Orbit Controls
    let dragging = false;
    let lastX = 0;
    let orbitTheta = Math.PI * 0.25;
    let orbitPitch = 0.32;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      orbitTheta -= dx * 0.01;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (autoRotateRef.current && !dragging) {
        orbitTheta += dt * 0.45;
      }

      const radius = 6.2;
      camera.position.x = Math.sin(orbitTheta) * Math.cos(orbitPitch) * radius;
      camera.position.y = Math.sin(orbitPitch) * radius + 0.65;
      camera.position.z = Math.cos(orbitTheta) * Math.cos(orbitPitch) * radius;
      camera.lookAt(0, 0.6, 0);

      const userData = vehicle.userData as any;
      if (Array.isArray(userData?.wheels)) {
        const wheelSpin = nitroOnRef.current ? dt * 16 : dt * 6;
        for (const w of userData.wheels) {
          w.rotation.x += wheelSpin;
        }
      }
      if (Array.isArray(userData?.nitroFlames)) {
        for (const f of userData.nitroFlames) {
          f.visible = nitroOnRef.current;
          if (nitroOnRef.current) {
            const pulse = 0.85 + Math.random() * 0.45;
            f.scale.set(pulse, pulse, 1 + Math.random() * 0.5);
          }
        }
      }

      if (smokeOnRef.current) {
        smokeSystem.emitFromVehicle(
          'engine_showcase',
          vehicle,
          nitroOnRef.current ? 185 : 92,
          nitroOnRef.current,
          dt,
        );
      }

      smokeSystem.update(dt);
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', handleResize);
      smokeSystem.dispose();
      if (envMap) envMap.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [carId, finish]);

  if (!webGlOk) {
    return (
      <div className="h-[280px] sm:h-[340px] rounded-xl bg-surface-dark border border-white/10 flex items-center justify-center text-xs font-mono text-text-muted p-4 text-center">
        3D WebGL Preview unavailable in this browser context.
      </div>
    );
  }

  return (
    <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#080d19]">
      <div ref={mountRef} className="w-full h-[270px] sm:h-[340px] select-none touch-none" />

      <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-black/70 border border-white/15 text-[10px] font-mono text-cyan-300 backdrop-blur-md">
        THREE.JS VEHICLE ENGINE // DRAG TO ORBIT 360&deg;
      </div>

      <div className="absolute bottom-3 right-3 flex flex-wrap gap-1.5 z-10">
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold border backdrop-blur-md flex items-center space-x-1 transition ${
            autoRotate ? 'bg-accent text-black border-accent' : 'bg-black/70 text-slate-300 border-white/15'
          }`}
        >
          <RotateCw className="h-3 w-3" />
          <span>Spin</span>
        </button>
        <button
          type="button"
          onClick={() => setSmokeOn((v) => !v)}
          className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold border backdrop-blur-md flex items-center space-x-1 transition ${
            smokeOn ? 'bg-primary text-white border-primary' : 'bg-black/70 text-slate-300 border-white/15'
          }`}
        >
          <Wind className="h-3 w-3" />
          <span>Exhaust</span>
        </button>
        <button
          type="button"
          onClick={() => setNitroOn((v) => !v)}
          className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold border backdrop-blur-md flex items-center space-x-1 transition ${
            nitroOn ? 'bg-amber-400 text-black border-amber-400' : 'bg-black/70 text-slate-300 border-white/15'
          }`}
        >
          <Sparkles className="h-3 w-3" />
          <span>Nitro</span>
        </button>
      </div>
    </div>
  );
}
