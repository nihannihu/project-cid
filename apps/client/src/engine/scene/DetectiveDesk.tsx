import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useOfficeStore } from '../../store/officeStore';
import {
  createCeilingFanShadowMaterial,
  createChaiSteamMaterial,
  createVolumetricLampConeMaterial,
} from '../shaders/noirShaders';
import {
  createFIRDocumentTexture,
  createLeatherBlotterTextures,
  createManilaFolderTexture,
  createSmartphoneScreenTexture,
  createTeakWoodTextures,
  createTerminalScreenTexture,
} from '../textures/proceduralPBR';
import { monsoonAudio } from '../audio/monsoonAudio';

export function DetectiveDesk() {
  const activeStation = useOfficeStore((s) => s.activeStation);
  const setActiveStation = useOfficeStore((s) => s.setActiveStation);
  const setHoveredProp = useOfficeStore((s) => s.setHoveredProp);
  const lampOn = useOfficeStore((s) => s.lampOn);
  const toggleLamp = useOfficeStore((s) => s.toggleLamp);
  const phoneRinging = useOfficeStore((s) => s.phoneRinging);
  const setPhoneRinging = useOfficeStore((s) => s.setPhoneRinging);
  const qualityTier = useOfficeStore((s) => s.qualityTier);
  const setWorkbenchOpen = useOfficeStore((s) => s.setWorkbenchOpen);
  const setPhoneOpen = useOfficeStore((s) => s.setPhoneOpen);
  const setTerminalOpen = useOfficeStore((s) => s.setTerminalOpen);
  const setDispatchOpen = useOfficeStore((s) => s.setDispatchOpen);
  const openForensicTool = useOfficeStore((s) => s.openForensicTool);

  const lampSpotRef = useRef<THREE.SpotLight>(null);
  const lampTargetRef = useRef<THREE.Object3D>(null);
  const handsetRef = useRef<THREE.Group>(null);
  const dustRef = useRef<THREE.Points>(null);

  const teakTex = useMemo(() => createTeakWoodTextures(), []);
  const blotterTex = useMemo(() => createLeatherBlotterTextures(), []);
  const firTex = useMemo(() => createFIRDocumentTexture(), []);
  const manilaTex = useMemo(() => createManilaFolderTexture(), []);
  const terminalTex = useMemo(() => createTerminalScreenTexture(), []);
  const phoneTex = useMemo(() => createSmartphoneScreenTexture(), []);

  const lampConeMat = useMemo(() => createVolumetricLampConeMaterial(), []);
  const chaiSteamMat = useMemo(() => createChaiSteamMaterial(), []);
  const fanShadowMat = useMemo(() => createCeilingFanShadowMaterial(), []);

  // Soft circular bokeh sprite texture so dust motes NEVER render as hard squares
  const dustTexture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255, 228, 175, 0.95)');
    g.addColorStop(0.4, 'rgba(255, 198, 118, 0.45)');
    g.addColorStop(1, 'rgba(255, 175, 80, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }, []);

  // Illuminated golden dust motes floating lazily inside the tungsten lamp beam
  const dustGeometry = useMemo(() => {
    const count = 65;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = -0.34 + (Math.random() - 0.5) * 0.68;
      positions[i * 3 + 1] = 0.88 + Math.random() * 0.52;
      positions[i * 3 + 2] = -0.02 + (Math.random() - 0.5) * 0.56;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    // Bind SpotLight target once available
    if (lampSpotRef.current && lampTargetRef.current) {
      lampSpotRef.current.target = lampTargetRef.current;
    }

    // Warm subtle organic tungsten filament flicker (photographically exposed — crisp black ink on paper)
    const flicker = lampOn ? 1.0 + Math.sin(t * 17.0) * 0.006 + Math.sin(t * 43.0) * 0.004 : 0.0;
    lampConeMat.uniforms.uTime.value = t;
    lampConeMat.uniforms.uIntensity.value = flicker;
    if (lampSpotRef.current) {
      lampSpotRef.current.intensity = lampOn ? 3.1 * flicker : 0.0;
    }

    // Rising cutting chai steam
    chaiSteamMat.uniforms.uTime.value = t;

    // Overhead ceiling fan shadow sweep
    fanShadowMat.uniforms.uTime.value = t;
    fanShadowMat.uniforms.uOpacity.value = lampOn ? 0.14 : 0.05;

    // Floating dust motes drift
    if (dustRef.current) {
      dustRef.current.visible = lampOn && qualityTier !== 'efficiency';
      const posAttr = dustRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) + delta * (0.012 + (i % 5) * 0.004);
        let x = posAttr.getX(i) + Math.sin(t * 0.6 + i) * delta * 0.012;
        if (y > 1.44) y = 0.86;
        posAttr.setXY(i, x, y);
      }
      posAttr.needsUpdate = true;
    }

    // Physical vibration of Bakelite handset when rotary phone rings
    if (handsetRef.current) {
      if (phoneRinging) {
        const ringPulse = Math.sin(t * 58) * (Math.sin(t * 2.2) > -0.2 ? 1 : 0);
        handsetRef.current.position.y = 0.145 + Math.abs(ringPulse) * 0.004;
        handsetRef.current.rotation.z = ringPulse * 0.045;
      } else {
        handsetRef.current.position.y = 0.145;
        handsetRef.current.rotation.z = 0;
      }
    }
  });

  const navigate = (station: 'dossier' | 'terminal' | 'phone') => {
    if (activeStation !== station) {
      monsoonAudio.playStationShift();
      setActiveStation(station);
    }
  };

  const handleToggleLamp = () => {
    const next = !lampOn;
    toggleLamp();
    monsoonAudio.playLampSwitch(next);
  };

  const handlePhoneClick = () => {
    if (phoneRinging) {
      setPhoneRinging(false);
      monsoonAudio.setPhoneRing(false);
    }
    monsoonAudio.playPaperPickup();
    setDispatchOpen(true);
  };

  return (
    <group position={[0, 0, 0]}>
      {/* ============================================================
          1. HEAVY CARVED INDIAN TEAK EXECUTIVE DESK
         ============================================================ */}
      {/* Main Desktop Slab (Top at y = 0.78) */}
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.46, 0.06, 1.16]} />
        <meshStandardMaterial
          map={teakTex.map}
          bumpMap={teakTex.bumpMap}
          bumpScale={0.008}
          roughness={0.54}
          metalness={0.06}
        />
      </mesh>

      {/* Beveled Dark Teak Under-Apron */}
      <mesh position={[0, 0.68, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.32, 0.09, 1.02]} />
        <meshStandardMaterial color="#1f1109" roughness={0.68} />
      </mesh>

      {/* Left & Right Solid Drawer Pedestals */}
      {[-0.92, 0.92].map((px, sideIdx) => (
        <group key={sideIdx} position={[px, 0.34, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.52, 0.68, 1.0]} />
            <meshStandardMaterial map={teakTex.map} color="#5a3b25" roughness={0.64} />
          </mesh>
          {/* Brass Drawer Pulls (facing player +Z) */}
          {[-0.18, 0.04, 0.24].map((dy, di) => (
            <mesh key={di} position={[0, dy, 0.515]}>
              <boxGeometry args={[0.14, 0.02, 0.025]} />
              <meshStandardMaterial color="#a68141" metalness={0.82} roughness={0.28} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Subtle Spinning Ceiling Fan Shadow Overlay Across Desk */}
      <mesh position={[0, 0.7815, 0]} rotation={[-Math.PI / 2, 0, 0]} material={fanShadowMat}>
        <planeGeometry args={[2.42, 1.12]} />
      </mesh>

      {/* DARK FOREST LEATHER DESK BLOTTER WITH GOLD TOOLING */}
      <mesh position={[-0.08, 0.784, 0.09]} receiveShadow>
        <boxGeometry args={[1.18, 0.007, 0.72]} />
        <meshStandardMaterial
          map={blotterTex.map}
          bumpMap={blotterTex.bumpMap}
          bumpScale={0.004}
          roughness={0.72}
          metalness={0.06}
        />
      </mesh>

      {/* ============================================================
          2. ARTICULATED BRASS & EMERALD BANKER'S TUNGSTEN DESK LAMP
         ============================================================ */}
      <group
        position={[-0.68, 0.78, -0.34]}
        rotation={[0, 0.52, 0]}
        onClick={(e) => {
          e.stopPropagation();
          handleToggleLamp();
        }}
        onPointerOver={() => setHoveredProp(`Tungsten Desk Lamp · Click to Switch ${lampOn ? 'Off' : 'On'}`)}
        onPointerOut={() => setHoveredProp(null)}
      >
        {/* Heavy Stepped Antique Brass Base */}
        <mesh position={[0, 0.022, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.135, 0.044, 28]} />
          <meshStandardMaterial color="#9e7a3c" metalness={0.86} roughness={0.26} />
        </mesh>
        {/* Toggle Switch Knob */}
        <mesh position={[0.06, 0.052, 0.05]}>
          <cylinderGeometry args={[0.012, 0.014, 0.022, 12]} />
          <meshStandardMaterial color="#d1ad66" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Vertical Lower Brass Stem */}
        <mesh position={[0, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.014, 0.018, 0.42, 14]} />
          <meshStandardMaterial color="#9e7a3c" metalness={0.86} roughness={0.26} />
        </mesh>
        {/* Hinged Elbow Joint */}
        <mesh position={[0, 0.45, 0]}>
          <sphereGeometry args={[0.026, 14, 14]} />
          <meshStandardMaterial color="#b38c46" metalness={0.88} roughness={0.22} />
        </mesh>
        {/* Forward Cantilevered Brass Arm Reaching Over the Case Dossier */}
        <mesh position={[0.15, 0.55, 0]} rotation={[0, 0, -0.98]} castShadow>
          <cylinderGeometry args={[0.012, 0.014, 0.36, 12]} />
          <meshStandardMaterial color="#9e7a3c" metalness={0.86} roughness={0.26} />
        </mesh>
        {/* Iconic Emerald Banker's Shade */}
        <group position={[0.31, 0.62, 0]} rotation={[0, 0, -0.22]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.045, 0.155, 0.13, 24, 1, true]} />
            <meshStandardMaterial
              color="#144530"
              emissive={lampOn ? '#1e5c3e' : '#000000'}
              emissiveIntensity={lampOn ? 0.55 : 0}
              roughness={0.25}
              metalness={0.2}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Brass Shade Cap */}
          <mesh position={[0, 0.065, 0]}>
            <cylinderGeometry args={[0.032, 0.048, 0.025, 18]} />
            <meshStandardMaterial color="#a88340" metalness={0.88} roughness={0.24} />
          </mesh>
          {/* Glowing Warm Tungsten Bulb */}
          <mesh position={[0, -0.02, 0]}>
            <sphereGeometry args={[0.036, 16, 16]} />
            <meshStandardMaterial
              color={lampOn ? '#fff2d6' : '#554c42'}
              emissive={lampOn ? '#ffaa44' : '#000000'}
              emissiveIntensity={lampOn ? 4.8 : 0}
              toneMapped={false}
            />
          </mesh>
          {/* Volumetric Dusty Amber Light Cone */}
          <mesh position={[0, -0.37, 0]} material={lampConeMat}>
            <coneGeometry args={[0.42, 0.68, 28, 1, true]} />
          </mesh>
        </group>
      </group>

      {/* Primary Hero Tungsten SpotLight (warm halogen #ffe2b8 so ink has razor print contrast!) */}
      <object3D ref={lampTargetRef} position={[-0.105, 0.78, 0.125]} />
      <spotLight
        ref={lampSpotRef}
        position={[-0.41, 1.37, -0.18]}
        angle={0.86}
        penumbra={0.76}
        intensity={lampOn ? 3.1 : 0}
        distance={4.8}
        decay={1.85}
        color="#ffe2b8"
        castShadow={qualityTier !== 'efficiency'}
        shadow-mapSize-width={qualityTier === 'ultra' ? 2048 : 1024}
        shadow-mapSize-height={qualityTier === 'ultra' ? 2048 : 1024}
        shadow-bias={-0.0004}
      />
      {/* Warm amber bounce fill right beneath lamp */}
      <pointLight
        position={[-0.36, 1.18, -0.14]}
        color="#ffc074"
        intensity={lampOn ? 0.45 : 0}
        distance={2.8}
        decay={2}
      />

      {/* Soft Circular Golden Dust Motes in Tungsten Beam */}
      <points ref={dustRef} geometry={dustGeometry}>
        <pointsMaterial
          map={dustTexture}
          color="#ffe2b5"
          size={0.018}
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* ============================================================
          3. CASE DOSSIER STACK & OFFICIAL FIR FORM IIF-I
         ============================================================ */}
      <group
        position={[-0.12, 0.79, 0.11]}
        rotation={[0, -0.02, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (activeStation === 'dossier') {
            monsoonAudio.playPaperPickup();
            setWorkbenchOpen(true);
          } else {
            navigate('dossier');
          }
        }}
        onPointerOver={() =>
          setHoveredProp(
            activeStation === 'dossier'
              ? 'Case File 0418/2026 · Click to Open Physical Dossier Workbench'
              : 'Case File 0418/2026 · Carriage No. 4 (Click to Inspect)'
          )
        }
        onPointerOut={() => setHoveredProp(null)}
      >
        {/* Bottom Manila Folder */}
        <mesh position={[-0.03, 0.006, -0.02]} rotation={[0, 0.05, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.012, 0.48]} />
          <meshStandardMaterial map={manilaTex} roughness={0.86} />
        </mesh>
        {/* Protruding Red File Tab */}
        <mesh position={[-0.14, 0.007, -0.268]} rotation={[0, 0.05, 0]}>
          <boxGeometry args={[0.12, 0.008, 0.032]} />
          <meshStandardMaterial color="#8c2520" roughness={0.8} />
        </mesh>
        {/* Second Offset Manila Folder */}
        <mesh position={[0.02, 0.016, 0.01]} rotation={[0, -0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.36, 0.008, 0.46]} />
          <meshStandardMaterial color="#c4a068" roughness={0.88} />
        </mesh>
        {/* Top Official FIR Form IIF-I Sheet (Ultra-HD 1536x2048, crisp straight reading angle) */}
        <mesh position={[0.015, 0.022, 0.015]} rotation={[-Math.PI / 2, 0, 0.01]} receiveShadow>
          <planeGeometry args={[0.31, 0.415]} />
          <meshStandardMaterial map={firTex} roughness={0.88} metalness={0.0} />
        </mesh>
        {/* Red Wax Grease Marker Resting Across Corner */}
        <mesh position={[0.16, 0.029, 0.11]} rotation={[0, 0.58, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.0065, 0.0065, 0.16, 10]} />
          <meshStandardMaterial color="#a61e1c" roughness={0.48} />
        </mesh>
      </group>

      {/* ============================================================
          4. STEAMING INDIAN CUTTING CHAI GLASS ON STEEL SAUCER
         ============================================================ */}
      <group position={[0.32, 0.784, -0.06]}>
        {/* Tarnished Stainless Steel Saucer */}
        <mesh position={[0, 0.005, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.068, 0.052, 0.01, 24]} />
          <meshStandardMaterial color="#5c6268" metalness={0.72} roughness={0.42} />
        </mesh>
        {/* Fluted Cutting Chai Glass (12 facets for authentic Indian tapri silhouette) */}
        <mesh position={[0, 0.052, 0]} castShadow>
          <cylinderGeometry args={[0.034, 0.025, 0.088, 12]} />
          <meshPhysicalMaterial
            color="#e7efe8"
            transparent
            opacity={0.42}
            roughness={0.12}
            transmission={0.55}
            thickness={0.01}
          />
        </mesh>
        {/* Warm Steaming Masala Chai Liquid Inside */}
        <mesh position={[0, 0.044, 0]}>
          <cylinderGeometry args={[0.03, 0.022, 0.066, 16]} />
          <meshStandardMaterial color="#8f4e22" roughness={0.28} metalness={0.05} />
        </mesh>
        {/* Crossed Volumetric Steam Ribbons */}
        <mesh position={[0, 0.19, 0]} material={chaiSteamMat}>
          <planeGeometry args={[0.11, 0.24, 1, 14]} />
        </mesh>
        <mesh position={[0, 0.19, 0]} rotation={[0, Math.PI / 2, 0]} material={chaiSteamMat}>
          <planeGeometry args={[0.11, 0.24, 1, 14]} />
        </mesh>
      </group>

      {/* ============================================================
          5. HEAVY BLACK BAKELITE ROTARY LANDLINE PHONE
         ============================================================ */}
      <group
        position={[-0.80, 0.78, 0.20]}
        rotation={[0, 0.44, 0]}
        onClick={(e) => {
          e.stopPropagation();
          handlePhoneClick();
        }}
        onPointerOver={() =>
          setHoveredProp(
            phoneRinging
              ? 'Incoming Dispatch · Click Handset to Answer'
              : 'Bureau Rotary Landline · Click for Informant Calls & Dispatches'
          )
        }
        onPointerOut={() => setHoveredProp(null)}
      >
        {/* Sculpted Bakelite Base */}
        <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.21, 0.11, 0.23]} />
          <meshStandardMaterial color="#141416" roughness={0.32} metalness={0.12} />
        </mesh>
        {/* Slanted Front Face + Brass/Silver Finger Wheel Rotary Dial */}
        <group position={[0, 0.072, 0.105]} rotation={[-0.58, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.058, 0.062, 0.016, 24]} />
            <meshStandardMaterial color="#d8cfb8" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.011, 0]}>
            <cylinderGeometry args={[0.052, 0.052, 0.008, 24]} />
            <meshStandardMaterial color="#8f7038" metalness={0.8} roughness={0.32} transparent opacity={0.72} />
          </mesh>
        </group>
        {/* Cradle Prongs */}
        {[-0.065, 0.065].map((cx, i) => (
          <mesh key={i} position={[cx, 0.12, -0.025]} castShadow>
            <boxGeometry args={[0.022, 0.045, 0.05]} />
            <meshStandardMaterial color="#18181a" roughness={0.35} />
          </mesh>
        ))}
        {/* Curved Heavy Handset (Shakes When Ringing!) */}
        <group ref={handsetRef} position={[0, 0.145, -0.025]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.24, 14]} />
            <meshStandardMaterial color="#151517" roughness={0.28} metalness={0.1} />
          </mesh>
          <mesh position={[-0.125, -0.012, 0]} rotation={[0, 0, 0.35]} castShadow>
            <cylinderGeometry args={[0.036, 0.028, 0.045, 16]} />
            <meshStandardMaterial color="#151517" roughness={0.28} />
          </mesh>
          <mesh position={[0.125, -0.012, 0]} rotation={[0, 0, -0.35]} castShadow>
            <cylinderGeometry args={[0.036, 0.028, 0.045, 16]} />
            <meshStandardMaterial color="#151517" roughness={0.28} />
          </mesh>
        </group>
        {/* Incoming Dispatch Amber/Red Indicator LED */}
        <mesh position={[0.075, 0.112, 0.07]}>
          <sphereGeometry args={[0.008, 10, 10]} />
          <meshStandardMaterial
            color={phoneRinging ? '#ff3b30' : '#4a1b18'}
            emissive={phoneRinging ? '#ff3b30' : '#2a0c0a'}
            emissiveIntensity={phoneRinging ? 4.0 : 0.4}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* ============================================================
          6. BUREAU WORKSTATION CRT/LCD TERMINAL + KEYBOARD
         ============================================================ */}
      <group
        position={[0.72, 0.78, -0.18]}
        rotation={[0, -0.42, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (activeStation === 'terminal') {
            monsoonAudio.playLampSwitch(true);
            setTerminalOpen(true);
          } else {
            navigate('terminal');
          }
        }}
        onPointerOver={() =>
          setHoveredProp(
            activeStation === 'terminal'
              ? 'Bureau CCTNS Terminal · Click to Access Intranet OS'
              : 'Bureau CCTNS Terminal · Click to Focus'
          )
        }
        onPointerOut={() => setHoveredProp(null)}
      >
        {/* Swivel Pedestal Base */}
        <mesh position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[0.32, 0.06, 0.28]} />
          <meshStandardMaterial color="#2a2926" roughness={0.72} />
        </mesh>
        {/* Main Monitor Casing */}
        <mesh position={[0, 0.28, -0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.44, 0.38]} />
          <meshStandardMaterial color="#35332e" roughness={0.68} metalness={0.14} />
        </mesh>
        {/* Phosphor Intranet Screen (Matte Anti-Glare CRT — zero point-light hotspot dot!) */}
        <mesh position={[0, 0.285, 0.172]}>
          <planeGeometry args={[0.48, 0.36]} />
          <meshBasicMaterial map={terminalTex} toneMapped={true} />
        </mesh>
        {/* Subtle Phosphor Green Spill Light positioned down near keyboard */}
        <pointLight position={[0, 0.14, 0.36]} color="#34b87c" intensity={0.32} distance={1.5} decay={2} />

        {/* Retro Mechanical Keyboard in Front of Monitor */}
        <mesh position={[0, 0.02, 0.34]} rotation={[0.08, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.44, 0.032, 0.16]} />
          <meshStandardMaterial color="#2b2a27" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.038, 0.34]} rotation={[0.08, 0, 0]}>
          <boxGeometry args={[0.4, 0.012, 0.12]} />
          <meshStandardMaterial color="#1c1c1b" roughness={0.82} />
        </mesh>
      </group>

      {/* ============================================================
          7. SEIZED SMARTPHONE ON EVIDENCE TRAY (MODERN CONTRAST!)
         ============================================================ */}
      <group
        position={[0.34, 0.785, 0.32]}
        rotation={[0, -0.18, 0]}
        onClick={(e) => {
          e.stopPropagation();
          if (activeStation === 'phone') {
            monsoonAudio.playPaperPickup();
            setPhoneOpen(true);
          } else {
            navigate('phone');
          }
        }}
        onPointerOver={() =>
          setHoveredProp(
            activeStation === 'phone'
              ? 'Seized Smartphone (Dr. V. Deshmukh) · Click to Unlock & Inspect'
              : 'Seized Smartphone (Dr. V. Deshmukh) · Click to Focus'
          )
        }
        onPointerOut={() => setHoveredProp(null)}
      >
        {/* Brushed Steel Forensic Evidence Tray */}
        <mesh position={[0, 0.004, 0]} receiveShadow castShadow>
          <boxGeometry args={[0.165, 0.008, 0.245]} />
          <meshStandardMaterial color="#5c636b" metalness={0.78} roughness={0.34} />
        </mesh>
        {/* Sleek Dark Titanium Smartphone Chassis */}
        <mesh position={[0, 0.013, 0]} castShadow>
          <boxGeometry args={[0.095, 0.011, 0.19]} />
          <meshStandardMaterial color="#181c22" metalness={0.75} roughness={0.22} />
        </mesh>
        {/* Razor-Crisp OLED Glass Lockscreen (zero specular pointLight hotspot!) */}
        <mesh position={[0, 0.0195, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.087, 0.178]} />
          <meshBasicMaterial map={phoneTex} toneMapped={true} />
        </mesh>
        {/* Subtle Cool Smartphone Ambient Halo */}
        <pointLight position={[0, 0.2, 0.04]} color="#4ea8ff" intensity={0.14} distance={0.75} decay={2} />
      </group>

      {/* ============================================================
          8. FORENSIC HARDWARE PROPS (MAGNIFYING GLASS & UV TORCH)
         ============================================================ */}
      {/* Brass Optical Magnifying Glass (Click to Open 3.8x Magnifier Lab) */}
      <group
        position={[-0.46, 0.79, 0.29]}
        rotation={[0, 0.65, 0]}
        onClick={(e) => {
          e.stopPropagation();
          monsoonAudio.playPaperPickup();
          openForensicTool('magnifier');
        }}
        onPointerOver={() => setHoveredProp('Optical Magnifying Glass · Click to Open Magnifier Lab')}
        onPointerOut={() => setHoveredProp(null)}
      >
        {/* Turned Walnut Handle */}
        <mesh position={[0, 0.008, 0.095]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.01, 0.013, 0.12, 12]} />
          <meshStandardMaterial color="#2a160c" roughness={0.48} />
        </mesh>
        {/* Brass Rim */}
        <mesh position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.048, 0.007, 12, 28]} />
          <meshStandardMaterial color="#b08a42" metalness={0.88} roughness={0.22} />
        </mesh>
        {/* Glass Lens */}
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.044, 24]} />
          <meshPhysicalMaterial
            color="#eef6ff"
            transparent
            opacity={0.36}
            roughness={0.05}
            metalness={0.1}
          />
        </mesh>
      </group>

      {/* Matte-Black UV Forensic Torch (Click to Open 365nm UV Blacklight Lab) */}
      <group
        position={[-0.56, 0.796, 0.11]}
        rotation={[0, 0.25, Math.PI / 2]}
        onClick={(e) => {
          e.stopPropagation();
          monsoonAudio.playLampSwitch(true);
          openForensicTool('uv');
        }}
        onPointerOver={() => setHoveredProp('365nm UV Forensic Torch · Click to Open UV Blacklight Lab')}
        onPointerOut={() => setHoveredProp(null)}
      >
        <mesh castShadow>
          <cylinderGeometry args={[0.015, 0.013, 0.17, 16]} />
          <meshStandardMaterial color="#18191c" roughness={0.45} metalness={0.62} />
        </mesh>
        {/* Deep Violet UV Lens Tip */}
        <mesh position={[0, 0.088, 0]}>
          <cylinderGeometry args={[0.017, 0.016, 0.014, 16]} />
          <meshStandardMaterial
            color="#4c1d95"
            emissive="#7c3aed"
            emissiveIntensity={1.6}
            roughness={0.15}
          />
        </mesh>
      </group>
    </group>
  );
}
