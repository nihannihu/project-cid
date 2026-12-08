import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useOfficeStore } from '../../store/officeStore';
import { createMonsoonRainWindowMaterial } from '../shaders/noirShaders';
import {
  createBureauTVTexture,
  createCorkboardTextures,
  createFramedNewspaperTexture,
  createPlasterWallTexture,
  createTeakWoodTextures,
  createWallClockTexture,
} from '../textures/proceduralPBR';
import { monsoonAudio } from '../audio/monsoonAudio';

interface OfficeArchitectureProps {
  lightningRef: React.MutableRefObject<number>;
}

export function OfficeArchitecture({ lightningRef }: OfficeArchitectureProps) {
  const activeStation = useOfficeStore((s) => s.activeStation);
  const setActiveStation = useOfficeStore((s) => s.setActiveStation);
  const setHoveredProp = useOfficeStore((s) => s.setHoveredProp);
  const lampOn = useOfficeStore((s) => s.lampOn);
  const qualityTier = useOfficeStore((s) => s.qualityTier);
  const setCorkboardOpen = useOfficeStore((s) => s.setCorkboardOpen);

  const secondHandRef = useRef<THREE.Mesh>(null);
  const minuteHandRef = useRef<THREE.Mesh>(null);
  const hourHandRef = useRef<THREE.Mesh>(null);
  const fanBladesRef = useRef<THREE.Group>(null);
  const tvLightRef = useRef<THREE.PointLight>(null);

  const rainWindowMat = useMemo(() => createMonsoonRainWindowMaterial(), []);
  const plasterTex = useMemo(() => createPlasterWallTexture(), []);
  const woodTex = useMemo(() => createTeakWoodTextures(), []);
  const corkTex = useMemo(() => createCorkboardTextures(), []);
  const clockTex = useMemo(() => createWallClockTexture(), []);
  const tvTex = useMemo(() => createBureauTVTexture(), []);
  const news1Tex = useMemo(
    () =>
      createFramedNewspaperTexture(
        'DOCKYARD RACKET BROKEN',
        'CID Special Branch Secures Ironclad Indictment',
        'MUMBAI · 12 MARCH 2025'
      ),
    []
  );
  const news2Tex = useMemo(
    () =>
      createFramedNewspaperTexture(
        'BHIWANDI PLANT BLAZE',
        'Eight Dead in Late-Night Pharma Annex Fire',
        'THANE · 19 NOVEMBER 2004'
      ),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    // Update hero monsoon rain window shader
    rainWindowMat.uniforms.uTime.value = t;
    rainWindowMat.uniforms.uLightning.value = lightningRef.current;
    rainWindowMat.uniforms.uLampGlow.value = lampOn ? 1.0 : 0.15;
    rainWindowMat.uniforms.uRainIntensity.value = qualityTier === 'efficiency' ? 0.78 : 1.0;

    // Live analog wall clock hands (real local time ticking cleanly)
    const now = new Date();
    const sec = now.getSeconds();
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;
    if (secondHandRef.current) secondHandRef.current.rotation.z = -(sec / 60) * Math.PI * 2;
    if (minuteHandRef.current) minuteHandRef.current.rotation.z = -(min / 60) * Math.PI * 2;
    if (hourHandRef.current) hourHandRef.current.rotation.z = -(hr / 12) * Math.PI * 2;

    // Slow moody ceiling fan rotation
    if (fanBladesRef.current) {
      fanBladesRef.current.rotation.y += delta * 1.15;
    }

    // Subtle breaking-news TV flicker on right wall
    if (tvLightRef.current) {
      tvLightRef.current.intensity = 0.55 + Math.sin(t * 7.3) * 0.08 + Math.sin(t * 19.1) * 0.04;
    }
  });

  const handleSelectStation = (station: 'corkboard' | 'window') => {
    if (activeStation !== station) {
      monsoonAudio.playStationShift();
      setActiveStation(station);
    }
  };

  return (
    <group>
      {/* Floor (Dark aged teak/stone bureau flooring) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[6.4, 5.8]} />
        <meshStandardMaterial
          map={woodTex.map}
          bumpMap={woodTex.bumpMap}
          bumpScale={0.01}
          color="#4c392a"
          roughness={0.78}
          metalness={0.05}
        />
      </mesh>

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.25, 0]}>
        <planeGeometry args={[6.4, 5.8]} />
        <meshStandardMaterial color="#121210" roughness={0.95} />
      </mesh>

      {/* Overhead Slowly Spinning Ceiling Fan */}
      <group position={[0, 3.02, -0.1]}>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.25, 12]} />
          <meshStandardMaterial color="#1b1815" metalness={0.6} roughness={0.4} />
        </mesh>
        <group ref={fanBladesRef}>
          <mesh>
            <cylinderGeometry args={[0.14, 0.14, 0.07, 16]} />
            <meshStandardMaterial color="#2a221b" metalness={0.55} roughness={0.4} />
          </mesh>
          {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle, i) => (
            <group key={i} rotation={[0, angle, 0]}>
              <mesh position={[0.45, 0, 0]} rotation={[0.12, 0, 0]}>
                <boxGeometry args={[0.72, 0.015, 0.13]} />
                <meshStandardMaterial color="#2b1b11" roughness={0.6} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* BACK WALL — Framed Around the Colonial Monsoon Window (z = -1.78) */}
      {/* Upper header above window */}
      <mesh position={[0, 2.98, -1.78]} receiveShadow>
        <boxGeometry args={[5.4, 0.62, 0.12]} />
        <meshStandardMaterial map={plasterTex} roughness={0.92} />
      </mesh>
      {/* Lower wall below window */}
      <mesh position={[0, 0.52, -1.78]} receiveShadow>
        <boxGeometry args={[5.4, 1.04, 0.12]} />
        <meshStandardMaterial map={woodTex.map} color="#3a2518" roughness={0.78} />
      </mesh>
      {/* Left pier beside window */}
      <mesh position={[-1.92, 1.85, -1.78]} receiveShadow>
        <boxGeometry args={[1.42, 1.85, 0.12]} />
        <meshStandardMaterial map={plasterTex} roughness={0.92} />
      </mesh>
      {/* Right pier beside window */}
      <mesh position={[1.92, 1.85, -1.78]} receiveShadow>
        <boxGeometry args={[1.42, 1.85, 0.12]} />
        <meshStandardMaterial map={plasterTex} roughness={0.92} />
      </mesh>

      {/* HERO MONSOON WINDOW — Recessed Colonial Steel-Grille Frame */}
      <group
        position={[0, 1.84, -1.82]}
        onClick={(e) => {
          e.stopPropagation();
          handleSelectStation('window');
        }}
        onPointerOver={() => setHoveredProp('Monsoon Window · Bhor Ghat Storm Front')}
        onPointerOut={() => setHoveredProp(null)}
      >
        {/* Rain-Streaked Glass Shader Pane */}
        <mesh position={[0, 0, -0.05]} material={rainWindowMat}>
          <planeGeometry args={[2.46, 1.72]} />
        </mesh>

        {/* Deep Weathered Teak/Iron Window Sill & Outer Frame */}
        <mesh position={[0, -0.88, 0.06]} receiveShadow>
          <boxGeometry args={[2.66, 0.08, 0.24]} />
          <meshStandardMaterial color="#1f1813" roughness={0.68} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.88, 0.04]}>
          <boxGeometry args={[2.62, 0.08, 0.2]} />
          <meshStandardMaterial color="#1a1614" roughness={0.7} metalness={0.25} />
        </mesh>
        <mesh position={[-1.26, 0, 0.04]}>
          <boxGeometry args={[0.1, 1.8, 0.2]} />
          <meshStandardMaterial color="#1a1614" roughness={0.7} metalness={0.25} />
        </mesh>
        <mesh position={[1.26, 0, 0.04]}>
          <boxGeometry args={[0.1, 1.8, 0.2]} />
          <meshStandardMaterial color="#1a1614" roughness={0.7} metalness={0.25} />
        </mesh>

        {/* Colonial Steel Mullions (Vertical + Horizontal Bars) */}
        {[-0.62, 0, 0.62].map((mx, i) => (
          <mesh key={`v-${i}`} position={[mx, 0, 0.01]}>
            <boxGeometry args={[0.045, 1.72, 0.05]} />
            <meshStandardMaterial color="#141416" roughness={0.55} metalness={0.65} />
          </mesh>
        ))}
        {[-0.28, 0.28].map((my, i) => (
          <mesh key={`h-${i}`} position={[0, my, 0.01]}>
            <boxGeometry args={[2.48, 0.038, 0.05]} />
            <meshStandardMaterial color="#141416" roughness={0.55} metalness={0.65} />
          </mesh>
        ))}

        {/* Venetian / Slatted Partial Blind Valance at Top */}
        <mesh position={[0, 0.78, 0.08]}>
          <boxGeometry args={[2.5, 0.14, 0.08]} />
          <meshStandardMaterial color="#231c17" roughness={0.8} />
        </mesh>
      </group>

      {/* LIVE TICKING ANALOG WALL CLOCK (Back-Right Pier — framed in establishing shot) */}
      <group position={[1.56, 2.18, -1.69]}>
        {/* Aged Brass Rim */}
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.23, 0.24, 0.055, 32]} />
          <meshStandardMaterial color="#6e532b" metalness={0.78} roughness={0.34} />
        </mesh>
        {/* Ivory Dial */}
        <mesh position={[0, 0, 0.03]}>
          <circleGeometry args={[0.205, 32]} />
          <meshStandardMaterial map={clockTex} roughness={0.72} />
        </mesh>
        {/* Hour Hand */}
        <mesh ref={hourHandRef} position={[0, 0, 0.036]}>
          <boxGeometry args={[0.014, 0.11, 0.004]} />
          <meshStandardMaterial color="#161310" />
        </mesh>
        {/* Minute Hand */}
        <mesh ref={minuteHandRef} position={[0, 0, 0.04]}>
          <boxGeometry args={[0.009, 0.155, 0.004]} />
          <meshStandardMaterial color="#161310" />
        </mesh>
        {/* Crimson Second Hand */}
        <mesh ref={secondHandRef} position={[0, 0, 0.044]}>
          <boxGeometry args={[0.005, 0.17, 0.004]} />
          <meshStandardMaterial color="#9e2420" />
        </mesh>
        {/* Center Brass Pin */}
        <mesh position={[0, 0, 0.048]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.01, 12]} />
          <meshStandardMaterial color="#b88c42" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* FRAMED NEWSPAPER CLIPPINGS (Back-Left Pier) */}
      <group position={[-1.78, 2.12, -1.7]}>
        <mesh castShadow>
          <boxGeometry args={[0.42, 0.52, 0.03]} />
          <meshStandardMaterial color="#1d140e" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.017]}>
          <planeGeometry args={[0.36, 0.46]} />
          <meshStandardMaterial map={news2Tex} roughness={0.78} />
        </mesh>
      </group>
      <group position={[-1.78, 1.48, -1.7]}>
        <mesh castShadow>
          <boxGeometry args={[0.42, 0.52, 0.03]} />
          <meshStandardMaterial color="#1d140e" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.017]}>
          <planeGeometry args={[0.36, 0.46]} />
          <meshStandardMaterial map={news1Tex} roughness={0.78} />
        </mesh>
      </group>

      {/* LEFT WALL — Plaster, Wainscot & SPRAWLING INTERACTIVE CORKBOARD (x = -2.35) */}
      <group position={[-2.35, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 2.15, 0]} receiveShadow>
          <planeGeometry args={[5.4, 2.25]} />
          <meshStandardMaterial map={plasterTex} roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.55, 0.02]} receiveShadow>
          <boxGeometry args={[5.4, 1.1, 0.04]} />
          <meshStandardMaterial map={woodTex.map} color="#342014" roughness={0.75} />
        </mesh>

        {/* THE EVIDENCE CORKBOARD */}
        <group
          position={[0.18, 1.66, 0.05]}
          onClick={(e) => {
            e.stopPropagation();
            if (activeStation === 'corkboard') {
              monsoonAudio.playPinClick();
              setCorkboardOpen(true);
            } else {
              handleSelectStation('corkboard');
            }
          }}
          onPointerOver={() =>
            setHoveredProp(
              activeStation === 'corkboard'
                ? 'Evidence Board · Click to Pin & String Clues'
                : 'Evidence Board · Click to Inspect'
            )
          }
          onPointerOut={() => setHoveredProp(null)}
        >
          {/* Mahogany Frame */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.16, 1.32, 0.055]} />
            <meshStandardMaterial color="#2a170c" roughness={0.62} />
          </mesh>
          {/* Speckled Cork Surface + Pinned Evidence */}
          <mesh position={[0, 0, 0.032]} receiveShadow>
            <planeGeometry args={[2.02, 1.18]} />
            <meshStandardMaterial
              map={corkTex.map}
              bumpMap={corkTex.bumpMap}
              bumpScale={0.015}
              roughness={0.88}
            />
          </mesh>
          {/* Horizontal Overhead Brass Gallery Sconce Illuminating Corkboard */}
          <mesh position={[0, 0.72, 0.14]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.024, 0.028, 0.62, 14]} />
            <meshStandardMaterial color="#8f6c36" metalness={0.82} roughness={0.28} />
          </mesh>
          <pointLight position={[0, 0.56, 0.52]} color="#ffbf72" intensity={1.35} distance={3.4} decay={2} />
        </group>
      </group>

      {/* RIGHT WALL — Plaster, Wainscot, Olive Steel Filing Cabinet & Vintage Bureau TV (x = 2.35) */}
      <group position={[2.35, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 2.15, 0]} receiveShadow>
          <planeGeometry args={[5.4, 2.25]} />
          <meshStandardMaterial map={plasterTex} roughness={0.92} />
        </mesh>
        <mesh position={[0, 0.55, 0.02]} receiveShadow>
          <boxGeometry args={[5.4, 1.1, 0.04]} />
          <meshStandardMaterial map={woodTex.map} color="#342014" roughness={0.75} />
        </mesh>
      </group>

      {/* Heavy Olive-Green Steel Filing Cabinet (Right-Rear Corner) */}
      <group position={[1.92, 0.68, -1.16]} rotation={[0, -0.18, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.58, 1.36, 0.64]} />
          <meshStandardMaterial color="#2c342b" roughness={0.58} metalness={0.42} />
        </mesh>
        {/* 4 Industrial Drawers with Brass Label Slots & Handles */}
        {[-0.46, -0.15, 0.16, 0.47].map((dy, idx) => (
          <group key={idx} position={[0, dy, 0.325]}>
            <mesh>
              <boxGeometry args={[0.52, 0.27, 0.02]} />
              <meshStandardMaterial color="#262e25" roughness={0.55} metalness={0.45} />
            </mesh>
            {/* Brass Handle */}
            <mesh position={[0, -0.02, 0.025]}>
              <boxGeometry args={[0.14, 0.022, 0.03]} />
              <meshStandardMaterial color="#9c7a3e" metalness={0.82} roughness={0.3} />
            </mesh>
            {/* Label Slot */}
            <mesh position={[0, 0.065, 0.015]}>
              <boxGeometry args={[0.12, 0.055, 0.01]} />
              <meshStandardMaterial color="#d8cbb0" roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Wall-Mounted Vintage Bureau TV (Right Wall, Breaking Monsoon News) */}
      <group position={[2.06, 2.02, -0.18]} rotation={[0.08, -Math.PI / 2 + 0.24, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.66, 0.5, 0.34]} />
          <meshStandardMaterial color="#1d1e20" roughness={0.62} metalness={0.28} />
        </mesh>
        <mesh position={[0, 0.01, 0.175]}>
          <planeGeometry args={[0.56, 0.41]} />
          <meshStandardMaterial
            map={tvTex}
            emissiveMap={tvTex}
            emissive="#ffffff"
            emissiveIntensity={0.82}
            roughness={0.2}
          />
        </mesh>
        <pointLight ref={tvLightRef} position={[0, 0, 0.45]} color="#68a2db" intensity={0.55} distance={2.6} decay={2} />
      </group>
    </group>
  );
}
