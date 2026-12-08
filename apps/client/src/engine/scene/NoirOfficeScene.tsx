import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, Noise, Vignette } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { useOfficeStore } from '../../store/officeStore';
import { OfficeArchitecture } from './OfficeArchitecture';
import { DetectiveDesk } from './DetectiveDesk';
import { CameraRig } from './CameraRig';
import { monsoonAudio } from '../audio/monsoonAudio';

function LightningAndAtmosphere({ lightningRef }: { lightningRef: React.MutableRefObject<number> }) {
  const lightningPulseId = useOfficeStore((s) => s.lightningPulseId);
  const enteredOffice = useOfficeStore((s) => s.enteredOffice);
  const windowLightRef = useRef<THREE.DirectionalLight>(null);

  const flashTimer = useRef(0);
  const nextAutoFlash = useRef(9.5);
  const lastPulseId = useRef(lightningPulseId);

  const startFlash = () => {
    flashTimer.current = 0.72; // 720ms realistic double-strike envelope
    if (enteredOffice) {
      monsoonAudio.playThunder(1.3 + Math.random() * 1.1);
    }
  };

  useEffect(() => {
    if (lightningPulseId !== lastPulseId.current) {
      lastPulseId.current = lightningPulseId;
      startFlash();
    }
  }, [lightningPulseId]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    nextAutoFlash.current -= dt;
    if (nextAutoFlash.current <= 0) {
      startFlash();
      nextAutoFlash.current = 14 + Math.random() * 16;
    }

    let intensity = 0;
    if (flashTimer.current > 0) {
      flashTimer.current = Math.max(0, flashTimer.current - dt);
      const p = flashTimer.current / 0.72; // 1 -> 0
      // Double-strike monsoon lightning silhouette
      if (p > 0.82) intensity = (1.0 - p) * 5.2;
      else if (p > 0.66) intensity = 0.25;
      else if (p > 0.44) intensity = 1.0;
      else intensity = Math.pow(p / 0.44, 2.2) * 0.85;
    }

    lightningRef.current = intensity;

    if (windowLightRef.current) {
      // Base cold cyan-blue monsoon rim light + dramatic flash spike
      windowLightRef.current.intensity = 0.85 + intensity * 4.4;
    }
  });

  return (
    <>
      {/* Moody low ambient base with gentle fill to sculpt dark Bakelite & teak */}
      <ambientLight intensity={0.28} color="#344052" />
      <hemisphereLight args={['#3e597a', '#21160d', 0.38]} />

      {/* Cool Monsoon Window Rim Light streaming from behind the desk */}
      <directionalLight
        ref={windowLightRef}
        position={[0.15, 2.05, -2.2]}
        color="#6a9ad4"
        intensity={0.85}
      />

      {/* Subtle warm back-fill to separate dark Bakelite & teak contours */}
      <pointLight position={[-1.4, 2.2, 1.3]} color="#c98542" intensity={0.42} distance={5.2} decay={2} />
    </>
  );
}

function TelemetryProbe() {
  const { gl, scene } = useThree();
  const setTelemetry = useOfficeStore((s) => s.setTelemetry);
  const frames = useRef(0);
  const accum = useRef(0);
  const sceneTriangles = useRef(0);
  const sceneMeshes = useRef(0);

  useEffect(() => {
    let tris = 0;
    let meshes = 0;
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry) {
        meshes += 1;
        const geo = obj.geometry;
        if (geo.index) tris += geo.index.count / 3;
        else if (geo.attributes.position) tris += geo.attributes.position.count / 3;
      }
    });
    sceneTriangles.current = Math.round(tris);
    sceneMeshes.current = meshes;
  }, [scene]);

  useFrame((_, delta) => {
    frames.current += 1;
    accum.current += delta;
    if (accum.current >= 0.6) {
      const fps = Math.round(frames.current / accum.current);
      setTelemetry({
        fps,
        triangles: sceneTriangles.current,
        drawCalls: Math.max(gl.info.render.calls, sceneMeshes.current),
      });
      frames.current = 0;
      accum.current = 0;
    }
  });

  return null;
}

function PostProcessingRig() {
  const qualityTier = useOfficeStore((s) => s.qualityTier);

  if (qualityTier === 'efficiency') {
    return null;
  }

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        intensity={qualityTier === 'ultra' ? 0.44 : 0.32}
        luminanceThreshold={1.18}
        luminanceSmoothing={0.28}
        mipmapBlur
      />
      <Noise
        premultiply
        blendFunction={BlendFunction.SOFT_LIGHT}
        opacity={qualityTier === 'ultra' ? 0.06 : 0.04}
      />
      <Vignette eskil={false} offset={0.24} darkness={0.68} />
    </EffectComposer>
  );
}

export function NoirOfficeScene() {
  const qualityTier = useOfficeStore((s) => s.qualityTier);
  const workbenchOpen = useOfficeStore((s) => s.workbenchOpen);
  const forensicsOpen = useOfficeStore((s) => s.forensicsOpen);
  const corkboardOpen = useOfficeStore((s) => s.corkboardOpen);
  const phoneOpen = useOfficeStore((s) => s.phoneOpen);
  const terminalOpen = useOfficeStore((s) => s.terminalOpen);
  const dispatchOpen = useOfficeStore((s) => s.dispatchOpen);
  const prosecutionOpen = useOfficeStore((s) => s.prosecutionOpen);
  const handbookOpen = useOfficeStore((s) => s.handbookOpen);
  const lightningRef = useRef(0);

  const dpr: [number, number] =
    qualityTier === 'ultra' ? [1, 1.75] : qualityTier === 'balanced' ? [1, 1.25] : [0.85, 1];

  return (
    <div className="fixed inset-0 w-full h-full bg-[#060709]">
      <Canvas
        frameloop={
          workbenchOpen ||
          forensicsOpen ||
          corkboardOpen ||
          phoneOpen ||
          terminalOpen ||
          dispatchOpen ||
          prosecutionOpen ||
          handbookOpen
            ? 'demand'
            : 'always'
        }
        shadows={qualityTier !== 'efficiency'}
        dpr={dpr}
        camera={{ position: [0, 1.72, 1.95], fov: 44, near: 0.08, far: 25 }}
        gl={{
          antialias: qualityTier !== 'efficiency',
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
      >
        <color attach="background" args={['#06070a']} />
        <fog attach="fog" args={['#080a0f', 3.4, 8.2]} />

        <LightningAndAtmosphere lightningRef={lightningRef} />
        <OfficeArchitecture lightningRef={lightningRef} />
        <DetectiveDesk />
        <CameraRig />
        <TelemetryProbe />
        <PostProcessingRig />
      </Canvas>
    </div>
  );
}
