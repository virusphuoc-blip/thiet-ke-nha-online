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
  preset: CameraPreset;
  trigger: number;
  walkMode: boolean;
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
  preset,
  trigger,
  walkMode,
  walkInputRef,
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, gl } = useThree();

  const keysRef = useRef<Set<string>>(new Set());
  const yawRef = useRef(0);
  const pitchRef = useRef(-0.08);
  const draggingLookRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });

  // Apply camera preset
  useEffect(() => {
    if (walkMode) return;
    const dist = Math.max(10, span * 1.48);
    const target = new THREE.Vector3(centerX, 2.1, centerY + 0.8);
    let pos: THREE.Vector3;

    switch (preset) {
      case 'overview':
        pos = new THREE.Vector3(centerX - dist * 0.7, dist * 0.48, centerY + dist * 1.08);
        break;
      case 'isometric':
        pos = new THREE.Vector3(centerX + dist * 0.95, dist * 0.78, centerY + dist * 0.95);
        break;
      case 'top':
        pos = new THREE.Vector3(centerX, dist * 1.5, centerY + 0.01);
        target.set(centerX, 0.4, centerY);
        break;
      case 'front':
        pos = new THREE.Vector3(centerX, dist * 0.28, centerY + dist * 1.28);
        break;
      case 'interior':
        pos = new THREE.Vector3(centerX - span * 0.22, 1.75, centerY + span * 0.26);
        target.set(centerX + span * 0.14, 1.15, centerY - span * 0.14);
        break;
    }

    camera.position.copy(pos);
    camera.lookAt(target);
    if (controlsRef.current) {
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
    }
  }, [preset, trigger, walkMode, centerX, centerY, span, camera]);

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
      activeKeys.clear();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [walkMode, gl.domElement]);

  useFrame((_, delta) => {
    if (!walkMode) return;
    const dt = Math.min(delta, 0.08);
    const speed = 3.2;

    const keys = keysRef.current;
    let forward = walkInputRef.current.forward;
    let right = walkInputRef.current.right;
    if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) right += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) right -= 1;

    if (walkInputRef.current.yawDelta !== 0) {
      yawRef.current += walkInputRef.current.yawDelta * dt * 1.8;
    }

    camera.rotation.order = 'YXZ';
    camera.rotation.set(pitchRef.current, yawRef.current, 0);

    if (forward !== 0 || right !== 0) {
      const fwdVec = new THREE.Vector3(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current));
      const rightVec = new THREE.Vector3(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current));
      camera.position.addScaledVector(fwdVec, forward * speed * dt);
      camera.position.addScaledVector(rightVec, right * speed * dt);
      camera.position.y = 1.65;
    }
  });

  if (walkMode) return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI / 2 - 0.04}
      minDistance={1.5}
      maxDistance={45}
    />
  );
};
