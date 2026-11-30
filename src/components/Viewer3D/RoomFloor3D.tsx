import React, { useMemo } from 'react';
import * as THREE from 'three';
import { FLOOR_MATERIALS } from '../../constants/app';
import type { Room } from '../../types/floorplan';
import { getFloorPbrSet } from './textures';

interface RoomFloor3DProps {
  room: Room;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export const RoomFloor3D: React.FC<RoomFloor3DProps> = ({ room, isSelected, onSelect }) => {
  const matMeta =
    FLOOR_MATERIALS.find((m) => m.id === room.floorMaterial) ?? FLOOR_MATERIALS[0];

  const pbr = useMemo(
    () => getFloorPbrSet(room.floorMaterial, room.floorTileSize, room.floorLayPattern),
    [room.floorMaterial, room.floorTileSize, room.floorLayPattern],
  );

  const geometry = useMemo(() => {
    if (room.points.length < 3) return null;
    const shape = new THREE.Shape();
    shape.moveTo(room.points[0].x, -room.points[0].y);
    for (let i = 1; i < room.points.length; i++) {
      shape.lineTo(room.points[i].x, -room.points[i].y);
    }
    shape.closePath();
    const geom = new THREE.ShapeGeometry(shape);
    geom.rotateX(-Math.PI / 2);
    return geom;
  }, [room.points]);

  if (!geometry) return null;

  // Tint white or subtle tint so real photographic Poly Haven texture shines through crisply
  const tintColor = isSelected ? '#dbeafe' : room.floorTint || '#ffffff';

  return (
    <mesh
      geometry={geometry}
      position={[0, 0.014, 0]}
      receiveShadow
      onClick={(e) => {
        e.stopPropagation();
        onSelect(room.id);
      }}
    >
      <meshStandardMaterial
        map={pbr.map}
        normalMap={pbr.normalMap}
        normalScale={new THREE.Vector2(0.55, 0.55)}
        roughnessMap={pbr.roughnessMap}
        color={tintColor}
        roughness={matMeta.roughness}
        metalness={matMeta.metalness}
        envMapIntensity={matMeta.roughness < 0.3 ? 1.35 : 0.85}
      />
    </mesh>
  );
};
