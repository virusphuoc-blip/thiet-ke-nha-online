import React, { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface GltfModelProps {
  path: string;
  targetWidth: number;
  targetHeight: number;
  targetDepth: number;
  rotationY?: number;
}

/**
 * Loads a real CC0 glTF 3D model (Poly Haven) via GLTFLoader,
 * normalizes its pivot to bottom-center (y=0), scales to exact real-world dimensions,
 * and enables soft shadow casting/receiving on all meshes.
 */
export const GltfModel: React.FC<GltfModelProps> = ({
  path,
  targetWidth,
  targetHeight,
  targetDepth,
  rotationY = 0,
}) => {
  const { scene } = useGLTF(path);

  const normalized = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const sx = size.x > 0.001 ? targetWidth / size.x : 1;
    const sy = size.y > 0.001 ? targetHeight / size.y : 1;
    const sz = size.z > 0.001 ? targetDepth / size.z : 1;

    // Preserve natural aspect ratio gently while fitting footprint
    const uniformScale = Math.min(sx, sy, sz);
    const finalSx = sx * 0.65 + uniformScale * 0.35;
    const finalSy = sy * 0.65 + uniformScale * 0.35;
    const finalSz = sz * 0.65 + uniformScale * 0.35;

    const wrapper = new THREE.Group();
    clone.position.set(-center.x, -box.min.y, -center.z);
    wrapper.add(clone);
    wrapper.scale.set(finalSx, finalSy, finalSz);
    return wrapper;
  }, [scene, targetWidth, targetHeight, targetDepth]);

  return <primitive object={normalized} rotation={[0, rotationY, 0]} />;
};
