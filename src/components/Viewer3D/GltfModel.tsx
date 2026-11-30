import React, { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface GltfModelProps {
  path: string;
  targetWidth: number;
  targetHeight: number;
  targetDepth: number;
  rotationY?: number;
  /** Optional paint tint for vehicles (applies only to body/paint materials) */
  carPaintColor?: string;
}

const DRACO_DECODER_PATH = '/draco/';

/**
 * Loads a real CC0/MIT glTF/GLB 3D model via GLTFLoader (+ local Draco decoder),
 * normalizes its pivot to bottom-center (y=0), scales to exact real-world dimensions,
 * and enables soft shadow casting/receiving on all meshes.
 */
export const GltfModel: React.FC<GltfModelProps> = ({
  path,
  targetWidth,
  targetHeight,
  targetDepth,
  rotationY = 0,
  carPaintColor,
}) => {
  const { scene } = useGLTF(path, DRACO_DECODER_PATH);

  const normalized = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        if (carPaintColor && mesh.material) {
          const applyTint = (mat: THREE.Material): THREE.Material => {
            const name = (mat.name || mesh.name || '').toLowerCase();
            if (name.includes('body') || name.includes('paint') || name.includes('car_paint')) {
              const clonedMat = mat.clone() as THREE.MeshStandardMaterial;
              clonedMat.color = new THREE.Color(carPaintColor);
              clonedMat.metalness = Math.max(clonedMat.metalness ?? 0.6, 0.72);
              clonedMat.roughness = Math.min(clonedMat.roughness ?? 0.25, 0.2);
              return clonedMat;
            }
            return mat;
          };
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map(applyTint)
            : applyTint(mesh.material);
        }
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

    // Fit naturally without extreme distortion
    const uniformScale = Math.min(sx, sy, sz);
    const clampAxis = (axisScale: number) =>
      Math.min(uniformScale * 1.45, Math.max(uniformScale * 0.78, axisScale));

    const wrapper = new THREE.Group();
    clone.position.set(-center.x, -box.min.y, -center.z);
    wrapper.add(clone);
    wrapper.scale.set(clampAxis(sx), clampAxis(sy), clampAxis(sz));
    return wrapper;
  }, [scene, targetWidth, targetHeight, targetDepth, carPaintColor]);

  return <primitive object={normalized} rotation={[0, rotationY, 0]} />;
};
