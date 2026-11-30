import React, { useMemo } from 'react';
import * as THREE from 'three';
import { FLOOR_MATERIALS } from '../../constants/app';
import type { Room } from '../../types/floorplan';
import { getFloorTexture } from './textures';

interface RoomFloor3DProps {
  room: Room;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export const RoomFloor3D: React.FC<RoomFloor3DProps> = ({ room, isSelected, onSelect }) => {
  const matOption =
    FLOOR_MATERIALS.find((m) => m.id === room.floorMaterial) || FLOOR_MATERIALS[0];

  const geometry = useMemo(() => {
    if (room.points.length < 3) return null;
    const shape = new THREE.Shape();
    room.points.forEach((p, idx) => {
      // Shape is in XY; rotated -PI/2 around X maps (x, y) -> (x, 0, -y), so pass (p.x, -p.y)
      if (idx === 0) shape.moveTo(p.x, -p.y);
      else shape.lineTo(p.x, -p.y);
    });
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, [room.points]);

  const texture = useMemo(() => getFloorTexture(room.floorMaterial), [room.floorMaterial]);

  if (!geometry) return null;

  return (
    <mesh
      geometry={geometry}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.012, 0]}
      receiveShadow
      onClick={(e) => {
        e.stopPropagation();
        onSelect(room.id);
      }}
    >
      <meshStandardMaterial
        map={texture}
        roughness={matOption.roughness}
        metalness={matOption.metalness}
        emissive={isSelected ? '#4f46e5' : '#000000'}
        emissiveIntensity={isSelected ? 0.12 : 0}
      />
    </mesh>
  );
};
