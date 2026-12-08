import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { type StationId, useOfficeStore } from '../../store/officeStore';

interface CameraPreset {
  pos: [number, number, number];
  lookAt: [number, number, number];
  fovDesktop: number;
  fovMobile: number;
  parallax: number;
  panScale: number;
}

/**
 * Mathematically square-on, distortion-free camera stations aligned directly
 * to each readable 3D prop's exact world position & surface normal.
 */
const STATION_PRESETS: Record<StationId, CameraPreset> = {
  overview: {
    pos: [0.02, 1.54, 1.88],
    lookAt: [0.0, 1.09, -0.28],
    fovDesktop: 48,
    fovMobile: 66,
    parallax: 0.065,
    panScale: 0.25,
  },
  dossier: {
    // Directly over the FIR Form IIF-I top page at [-0.105, 0.812, 0.125]
    pos: [-0.105, 1.46, 0.23],
    lookAt: [-0.105, 0.812, 0.125],
    fovDesktop: 39,
    fovMobile: 48,
    parallax: 0.008,
    panScale: 0.42,
  },
  corkboard: {
    // Perpendicular to Corkboard world center [-2.27, 1.66, -0.18]
    pos: [-0.30, 1.66, -0.18],
    lookAt: [-2.27, 1.66, -0.18],
    fovDesktop: 44,
    fovMobile: 58,
    parallax: 0.015,
    panScale: 1.45,
  },
  terminal: {
    // Perpendicular to angled CRT screen world center [0.650, 1.065, -0.023]
    pos: [0.348, 1.065, 0.653],
    lookAt: [0.650, 1.065, -0.023],
    fovDesktop: 38,
    fovMobile: 50,
    parallax: 0.008,
    panScale: 0.36,
  },
  phone: {
    // Overhead onto Seized Smartphone at [0.34, 0.805, 0.32]
    pos: [0.34, 1.19, 0.41],
    lookAt: [0.34, 0.805, 0.32],
    fovDesktop: 35,
    fovMobile: 42,
    parallax: 0.006,
    panScale: 0.22,
  },
  window: {
    pos: [0.0, 1.78, 0.30],
    lookAt: [0.0, 1.82, -1.82],
    fovDesktop: 48,
    fovMobile: 62,
    parallax: 0.055,
    panScale: 0.8,
  },
};

export function CameraRig() {
  const { camera, size, gl } = useThree();
  const activeStation = useOfficeStore((s) => s.activeStation);
  const enteredOffice = useOfficeStore((s) => s.enteredOffice);
  const zoomLevel = useOfficeStore((s) => s.zoomLevel);
  const panX = useOfficeStore((s) => s.panX);
  const panY = useOfficeStore((s) => s.panY);

  const currentLookAt = useRef(new THREE.Vector3(-0.02, 1.14, -0.45));
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const pointer = useRef({ x: 0, y: 0 });
  const dragState = useRef({ active: false, lastX: 0, lastY: 0, pinchDist: 0 });

  const forwardVec = useRef(new THREE.Vector3());
  const rightVec = useRef(new THREE.Vector3());
  const upVec = useRef(new THREE.Vector3());
  const worldUp = useRef(new THREE.Vector3(0, 1, 0));

  useEffect(() => {
    const dom = gl.domElement;

    const onPointerMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);

      if (dragState.current.active && useOfficeStore.getState().enteredOffice) {
        const dx = (e.clientX - dragState.current.lastX) / window.innerWidth;
        const dy = (e.clientY - dragState.current.lastY) / window.innerHeight;
        dragState.current.lastX = e.clientX;
        dragState.current.lastY = e.clientY;
        const st = useOfficeStore.getState();
        if (st.activeStation !== 'overview' || st.zoomLevel > 1.05) {
          st.adjustPan(-dx * 1.4, dy * 1.4);
        }
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragState.current.active = true;
      dragState.current.lastX = e.clientX;
      dragState.current.lastY = e.clientY;
    };

    const onPointerUp = () => {
      dragState.current.active = false;
    };

    const onWheel = (e: WheelEvent) => {
      const st = useOfficeStore.getState();
      if (!st.enteredOffice || st.handbookOpen) return;
      e.preventDefault();
      const delta = -Math.sign(e.deltaY) * 0.24;
      st.adjustZoom(delta);
    };

    const onTouchMove = (e: TouchEvent) => {
      const st = useOfficeStore.getState();
      if (!st.enteredOffice || st.handbookOpen) return;
      if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.hypot(dx, dy);
        if (dragState.current.pinchDist > 0) {
          const ratio = (dist - dragState.current.pinchDist) * 0.008;
          st.adjustZoom(ratio);
        }
        dragState.current.pinchDist = dist;
      }
    };

    const onTouchEnd = () => {
      dragState.current.pinchDist = 0;
    };

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        pointer.current.x = Math.max(-1, Math.min(1, e.gamma / 35));
        pointer.current.y = Math.max(-1, Math.min(1, (e.beta - 45) / 35));
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    dom.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('deviceorientation', onOrientation, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.12);
    const aspect = size.width / Math.max(1, size.height);
    const isPortrait = aspect < 0.85;
    const isUltraWide = aspect >= 1.85;
    const preset = STATION_PRESETS[activeStation];
    const t = state.clock.elapsedTime;

    if (!enteredOffice) {
      targetPos.current.set(
        Math.sin(t * 0.16) * 0.14,
        1.72 + Math.cos(t * 0.12) * 0.03,
        isPortrait ? 2.28 : 1.95
      );
      targetLook.current.set(0.0, 1.24, -0.55);
    } else {
      // Base preset vectors
      const basePos = targetPos.current.set(
        preset.pos[0],
        preset.pos[1] - (isPortrait && activeStation === 'overview' ? 0.05 : 0),
        preset.pos[2] + (isPortrait && activeStation === 'overview' ? 0.52 : 0)
      );
      const baseLook = targetLook.current.set(preset.lookAt[0], preset.lookAt[1], preset.lookAt[2]);

      // Compute station's local camera right & up axes so pan always matches screen directions!
      forwardVec.current.subVectors(baseLook, basePos).normalize();
      if (Math.abs(forwardVec.current.y) > 0.92) {
        // Near-vertical top-down desk/phone view: right is +X, screen-up is -Z
        rightVec.current.set(1, 0, 0);
        upVec.current.set(0, 0, -1);
      } else {
        rightVec.current.crossVectors(forwardVec.current, worldUp.current).normalize();
        upVec.current.crossVectors(rightVec.current, forwardVec.current).normalize();
      }

      // Reduce parallax smoothly when zoomed in so reading stays rock-steady
      const parallaxDamp = preset.parallax / (zoomLevel * zoomLevel);
      const px = pointer.current.x * parallaxDamp;
      const py = pointer.current.y * parallaxDamp * 0.65;
      const breath = zoomLevel > 1.15 ? 0 : Math.sin(t * 0.85) * 0.004;

      // Apply user pan along the station's exact local viewing plane
      const panShiftX = panX * preset.panScale;
      const panShiftY = panY * preset.panScale;

      basePos
        .addScaledVector(rightVec.current, panShiftX + px)
        .addScaledVector(upVec.current, panShiftY + py + breath);
      baseLook
        .addScaledVector(rightVec.current, panShiftX + px * 0.25)
        .addScaledVector(upVec.current, panShiftY + py * 0.25);
    }

    const smooth = 1 - Math.exp(-5.4 * dt);
    camera.position.lerp(targetPos.current, smooth);
    currentLookAt.current.lerp(targetLook.current, smooth);
    camera.lookAt(currentLookAt.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      const baseFov = isPortrait
        ? preset.fovMobile
        : isUltraWide
        ? Math.max(34, preset.fovDesktop - 2)
        : preset.fovDesktop;
      const targetFov = enteredOffice ? baseFov / zoomLevel : baseFov;
      if (Math.abs(camera.fov - targetFov) > 0.04) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, smooth);
        camera.updateProjectionMatrix();
      }
    }
  });

  return null;
}
