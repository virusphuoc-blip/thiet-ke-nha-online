import React, { useEffect, useRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CameraPreset } from '../../types/floorplan';

interface CameraRigProps {
  centerX: number;
  centerY: number;
  span: number;
  interiorBounds?: { minX: number; maxX: number; minY: number; maxY: number };
  preset: CameraPreset;
  trigger: number;
  walkMode: boolean;
  flyThrough?: boolean;
  walkInputRef: React.MutableRefObject<{
    forward: number;
    right: number;
    yawDelta: number;
  }>;
}

export const CameraRig: React.FC<CameraRigProps> = ({
  centerX,
  centerY,
  span,
  interiorBounds,
  preset,
  trigger,
  walkMode,
  flyThrough = false,
  walkInputRef,
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, gl } = useThree();

  const keysRef = useRef<Set<string>>(new Set());
  const yawRef = useRef(0);
  const pitchRef = useRef(-0.08);
  const draggingLookRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const flyAngleRef = useRef(-0.65);

  // Apply camera preset
  useEffect(() => {
    if (walkMode || flyThrough) return;
    const dist = Math.max(10.5, span * 1.45);
    const target = new THREE.Vector3(centerX, 2.2, centerY + 0.8);
    let pos: THREE.Vector3;

    switch (preset) {
      case 'overview':
        pos = new THREE.Vector3(centerX - dist * 0.56, Math.min(5.0, dist * 0.27), centerY + dist * 1.06);
        target.set(centerX, 3.0, centerY + 0.4);
        break;
      case 'isometric':
        pos = new THREE.Vector3(centerX + dist * 0.92, dist * 0.72, centerY + dist * 0.92);
        break;
      case 'top':
        pos = new THREE.Vector3(centerX, dist * 1.45, centerY + 0.01);
        target.set(centerX, 0.4, centerY);
        break;
      case 'front':
        pos = new THREE.Vector3(centerX, dist * 0.24, centerY + dist * 1.24);
        break;
      case 'interior': {
        if (interiorBounds) {
          const rW = Math.max(2.4, interiorBounds.maxX - interiorBounds.minX);
          const rD = Math.max(2.4, interiorBounds.maxY - interiorBounds.minY);
          const roomCX = (interiorBounds.minX + interiorBounds.maxX) / 2;
          const roomCY = (interiorBounds.minY + interiorBounds.maxY) / 2;
          pos = new THREE.Vector3(
            roomCX - rW * 0.08,
            1.62,
            Math.min(interiorBounds.maxY - 0.55, roomCY + rD * 0.28),
          );
          target.set(
            roomCX + rW * 0.04,
            1.0,
            Math.max(interiorBounds.minY + 0.6, roomCY - rD * 0.14),
          );
        } else {
          pos = new THREE.Vector3(centerX - 0.5, 1.62, centerY + 1.4);
          target.set(centerX + 0.2, 1.0, centerY - 0.7);
        }
        break;
      }
    }

    camera.position.copy(pos);
    camera.lookAt(target);
    const syncControls = () => {
      if (!controlsRef.current) return;
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
    };
    syncControls();
    const rafId = requestAnimationFrame(syncControls);
    return () => cancelAnimationFrame(rafId);
  }, [preset, trigger, walkMode, flyThrough, centerX, centerY, span, interiorBounds, camera]);

  // Initialize walk mode eye-level camera
  useEffect(() => {
    if (!walkMode) return;
    camera.position.set(centerX - span * 0.18, 1.65, centerY + span * 0.22);
    yawRef.current = 0.5;
    pitchRef.current = -0.05;
    camera.rotation.order = 'YXZ';
    camera.rotation.set(pitchRef.current, yawRef.current, 0);
  }, [walkMode, centerX, centerY, span, camera]);

  // Keyboard & mouse drag listeners for Walk Mode
  useEffect(() => {
    if (!walkMode) return;
    const activeKeys = keysRef.current;

    const onKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') return;
      activeKeys.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      activeKeys.delete(e.code);
    };

    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      draggingLookRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingLookRef.current) return;
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
      yawRef.current -= dx * 0.0045;
      pitchRef.current = Math.max(-0.85, Math.min(0.65, pitchRef.current - dy * 0.0035));
    };
    const onPointerUp = () => {
      draggingLookRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      activeKeys.clear();
    };
  }, [walkMode, gl]);

  useFrame((_, delta) => {
    // Keep interior camera safely inside room walls (collision guard)
    if (preset === 'interior' && !walkMode && !flyThrough && interiorBounds) {
      const marginX = Math.min(0.45, (interiorBounds.maxX - interiorBounds.minX) * 0.15);
      const marginZ = Math.min(0.45, (interiorBounds.maxY - interiorBounds.minY) * 0.15);
      const clampedX = Math.max(
        interiorBounds.minX + marginX,
        Math.min(interiorBounds.maxX - marginX, camera.position.x),
      );
      const clampedZ = Math.max(
        interiorBounds.minY + marginZ,
        Math.min(interiorBounds.maxY - marginZ, camera.position.z),
      );
      const clampedY = Math.max(0.75, Math.min(2.45, camera.position.y));
      if (
        clampedX !== camera.position.x ||
        clampedZ !== camera.position.z ||
        clampedY !== camera.position.y
      ) {
        camera.position.set(clampedX, clampedY, clampedZ);
      }
    }

    // Cinematic 360° Fly-Through Orbit
    if (flyThrough && !walkMode) {
      flyAngleRef.current += delta * 0.42;
      const r = Math.max(12, span * 1.48);
      const y = r * 0.36 + Math.sin(flyAngleRef.current * 0.5) * 1.4;
      camera.position.set(
        centerX + Math.sin(flyAngleRef.current) * r,
        y,
        centerY + Math.cos(flyAngleRef.current) * r,
      );
      camera.lookAt(centerX, 2.2, centerY + 0.5);
      return;
    }

    if (!walkMode) return;
    const keys = keysRef.current;
    const input = walkInputRef.current;

    const speed = 3.2 * delta;
    const turnSpeed = 1.6 * delta;

    let forward = input.forward;
    let right = input.right;
    if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) right += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) right -= 1;

    if (input.yawDelta !== 0) {
      yawRef.current += input.yawDelta * turnSpeed;
    }

    camera.rotation.order = 'YXZ';
    camera.rotation.set(pitchRef.current, yawRef.current, 0);

    const sinY = Math.sin(yawRef.current);
    const cosY = Math.cos(yawRef.current);
    if (forward !== 0) {
      camera.position.x -= sinY * forward * speed;
      camera.position.z -= cosY * forward * speed;
    }
    if (right !== 0) {
      camera.position.x += cosY * right * speed;
      camera.position.z -= sinY * right * speed;
    }
    camera.position.y = 1.65;
  });

  if (walkMode || flyThrough) return null;

  const isInterior = preset === 'interior';
  const roomW = interiorBounds ? Math.max(2.4, interiorBounds.maxX - interiorBounds.minX) : 4.6;
  const roomD = interiorBounds ? Math.max(2.4, interiorBounds.maxY - interiorBounds.minY) : 5.5;
  const interiorMaxDist = Math.max(2.4, Math.min(roomD * 0.62, 3.6));
  const interiorAzimuthLimit = Math.min(
    0.58,
    Math.asin(Math.min(0.82, Math.max(0.6, roomW * 0.5 - 0.48) / Math.max(1.8, interiorMaxDist * 0.85))),
  );

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isInterior}
      enableZoom
      enableRotate
      enablePan={!isInterior}
      dampingFactor={0.08}
      zoomSpeed={isInterior ? 0.9 : 1.0}
      rotateSpeed={isInterior ? 0.28 : 0.85}
      minDistance={isInterior ? 0.9 : 2.2}
      maxDistance={isInterior ? interiorMaxDist : 65}
      minAzimuthAngle={isInterior ? -interiorAzimuthLimit : -Infinity}
      maxAzimuthAngle={isInterior ? interiorAzimuthLimit : Infinity}
      minPolarAngle={isInterior ? Math.PI * 0.36 : 0.08}
      maxPolarAngle={isInterior ? Math.PI * 0.56 : Math.PI / 2 - 0.03}
    />
  );
};
