import React, { useMemo } from 'react';
import * as THREE from 'three';
import type { Opening, Wall } from '../../types/floorplan';
import { wallAngle, wallLength } from '../../utils/geometry';

interface Wall3DProps {
  wall: Wall;
  openings: Opening[];
  isSelected: boolean;
  wallCutaway: boolean;
  onSelectWall: (id: string) => void;
  onSelectOpening: (id: string) => void;
}

export const Wall3D: React.FC<Wall3DProps> = ({
  wall,
  openings,
  isSelected,
  wallCutaway,
  onSelectWall,
  onSelectOpening,
}) => {
  const length = wallLength(wall);
  const angle = wallAngle(wall);
  const effectiveHeight = wallCutaway ? Math.min(wall.height, 1.15) : wall.height;

  // Build extruded wall geometry with genuine holes punched for every door & window
  const { wallGeometry, clampedOpenings } = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(length, 0);
    shape.lineTo(length, effectiveHeight);
    shape.lineTo(0, effectiveHeight);
    shape.closePath();

    const validOpenings: Array<{
      op: Opening;
      left: number;
      right: number;
      bottom: number;
      top: number;
      width: number;
      height: number;
    }> = [];

    for (const op of openings) {
      const center = op.position * length;
      const halfW = Math.min(op.width / 2, length / 2 - 0.08);
      if (halfW <= 0.1) continue;
      const left = Math.max(0.06, center - halfW);
      const right = Math.min(length - 0.06, center + halfW);
      if (right - left <= 0.2) continue;

      const bottom = Math.max(0, op.sillHeight);
      const top = Math.min(effectiveHeight - 0.05, bottom + op.height);
      if (top - bottom <= 0.2) continue;

      const hole = new THREE.Path();
      hole.moveTo(left, bottom);
      hole.lineTo(right, bottom);
      hole.lineTo(right, top);
      hole.lineTo(left, top);
      hole.closePath();
      shape.holes.push(hole);

      validOpenings.push({
        op,
        left,
        right,
        bottom,
        top,
        width: right - left,
        height: top - bottom,
      });
    }

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: wall.thickness,
      bevelEnabled: false,
    });
    // Center wall thickness along Z=0
    geom.translate(0, 0, -wall.thickness / 2);
    geom.computeVertexNormals();

    return { wallGeometry: geom, clampedOpenings: validOpenings };
  }, [length, effectiveHeight, wall.thickness, openings]);

  if (length < 0.05) return null;

  const frameDepth = wall.thickness + 0.03;

  return (
    <group position={[wall.start.x, 0, wall.start.y]} rotation={[0, -angle, 0]}>
      {/* Main Wall Mesh */}
      <mesh
        geometry={wallGeometry}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectWall(wall.id);
        }}
      >
        <meshStandardMaterial
          color={isSelected ? '#c7d2fe' : wall.color}
          roughness={0.82}
          metalness={0.02}
        />
      </mesh>

      {/* Top cap trim in cutaway mode */}
      {wallCutaway && (
        <mesh position={[length / 2, effectiveHeight + 0.005, 0]} receiveShadow>
          <boxGeometry args={[length, 0.015, wall.thickness + 0.01]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
        </mesh>
      )}

      {/* Detailed 3D Doors & Windows */}
      {clampedOpenings.map(({ op, left, bottom, width, height }) => {
        const cx = left + width / 2;
        const cy = bottom + height / 2;
        const isWindow = op.type.startsWith('window');
        const frameT = 0.055;

        if (isWindow) {
          return (
            <group
              key={op.id}
              position={[cx, cy, 0]}
              onClick={(e) => {
                e.stopPropagation();
                onSelectOpening(op.id);
              }}
            >
              {/* Outer aluminum/wood window frame */}
              <mesh position={[0, height / 2 - frameT / 2, 0]} castShadow>
                <boxGeometry args={[width, frameT, frameDepth]} />
                <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.35} />
              </mesh>
              <mesh position={[0, -height / 2 + frameT / 2, 0]} castShadow>
                <boxGeometry args={[width + 0.06, frameT * 1.15, frameDepth + 0.06]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
              </mesh>
              <mesh position={[-width / 2 + frameT / 2, 0, 0]} castShadow>
                <boxGeometry args={[frameT, height, frameDepth]} />
                <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.35} />
              </mesh>
              <mesh position={[width / 2 - frameT / 2, 0, 0]} castShadow>
                <boxGeometry args={[frameT, height, frameDepth]} />
                <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.35} />
              </mesh>
              {/* Center mullion */}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.035, height - frameT * 2, frameDepth * 0.55]} />
                <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.35} />
              </mesh>
              {/* Semi-transparent glass pane */}
              <mesh>
                <boxGeometry args={[width - frameT * 2, height - frameT * 2, 0.018]} />
                <meshPhysicalMaterial
                  color="#bae6fd"
                  transparent
                  opacity={0.36}
                  roughness={0.08}
                  metalness={0.1}
                  transmission={0.35}
                />
              </mesh>
            </group>
          );
        }

        // Doors (single, double, sliding)
        return (
          <group
            key={op.id}
            position={[cx, cy, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectOpening(op.id);
            }}
          >
            {/* Door jambs & header */}
            <mesh position={[0, height / 2 - frameT / 2, 0]} castShadow>
              <boxGeometry args={[width, frameT, frameDepth]} />
              <meshStandardMaterial color="#6e472b" roughness={0.55} />
            </mesh>
            <mesh position={[-width / 2 + frameT / 2, 0, 0]} castShadow>
              <boxGeometry args={[frameT, height, frameDepth]} />
              <meshStandardMaterial color="#6e472b" roughness={0.55} />
            </mesh>
            <mesh position={[width / 2 - frameT / 2, 0, 0]} castShadow>
              <boxGeometry args={[frameT, height, frameDepth]} />
              <meshStandardMaterial color="#6e472b" roughness={0.55} />
            </mesh>

            {op.type === 'door-sliding' ? (
              <>
                {/* Two aluminum-framed glass sliding leaves */}
                <group position={[-width * 0.22, -0.02, -0.02]}>
                  <mesh castShadow>
                    <boxGeometry args={[width * 0.48, height - frameT, 0.035]} />
                    <meshPhysicalMaterial
                      color="#bae6fd"
                      transparent
                      opacity={0.42}
                      roughness={0.1}
                    />
                  </mesh>
                  <mesh position={[width * 0.2, 0, 0.025]}>
                    <boxGeometry args={[0.025, 0.26, 0.025]} />
                    <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.25} />
                  </mesh>
                </group>
                <group position={[width * 0.22, -0.02, 0.02]}>
                  <mesh castShadow>
                    <boxGeometry args={[width * 0.48, height - frameT, 0.035]} />
                    <meshPhysicalMaterial
                      color="#bae6fd"
                      transparent
                      opacity={0.42}
                      roughness={0.1}
                    />
                  </mesh>
                  <mesh position={[-width * 0.2, 0, 0.025]}>
                    <boxGeometry args={[0.025, 0.26, 0.025]} />
                    <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.25} />
                  </mesh>
                </group>
              </>
            ) : op.type === 'door-double' ? (
              <>
                {/* Left hinged leaf slightly open */}
                <group
                  position={[-width / 2 + frameT, 0, 0]}
                  rotation={[0, op.flip ? 0.22 : -0.22, 0]}
                >
                  <mesh position={[(width - frameT * 2) / 4, -frameT / 2, 0]} castShadow>
                    <boxGeometry args={[(width - frameT * 2) / 2 - 0.01, height - frameT, 0.045]} />
                    <meshStandardMaterial color="#8c5a36" roughness={0.5} />
                  </mesh>
                  <mesh position={[(width - frameT * 2) / 2 - 0.08, -0.08, 0.04]}>
                    <boxGeometry args={[0.025, 0.14, 0.04]} />
                    <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.2} />
                  </mesh>
                </group>
                {/* Right hinged leaf */}
                <group
                  position={[width / 2 - frameT, 0, 0]}
                  rotation={[0, op.flip ? -0.22 : 0.22, 0]}
                >
                  <mesh position={[-(width - frameT * 2) / 4, -frameT / 2, 0]} castShadow>
                    <boxGeometry args={[(width - frameT * 2) / 2 - 0.01, height - frameT, 0.045]} />
                    <meshStandardMaterial color="#8c5a36" roughness={0.5} />
                  </mesh>
                  <mesh position={[-(width - frameT * 2) / 2 + 0.08, -0.08, 0.04]}>
                    <boxGeometry args={[0.025, 0.14, 0.04]} />
                    <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.2} />
                  </mesh>
                </group>
              </>
            ) : (
              /* Single hinged wooden door leaf slightly ajar for realistic depth */
              <group
                position={[-width / 2 + frameT, 0, 0]}
                rotation={[0, op.flip ? 0.35 : -0.35, 0]}
              >
                <mesh position={[(width - frameT * 2) / 2, -frameT / 2, 0]} castShadow receiveShadow>
                  <boxGeometry args={[width - frameT * 2, height - frameT, 0.045]} />
                  <meshStandardMaterial color="#9a6740" roughness={0.52} />
                </mesh>
                {/* Decorative door inset panel */}
                <mesh position={[(width - frameT * 2) / 2, 0.2, 0.025]}>
                  <boxGeometry args={[(width - frameT * 2) * 0.65, height * 0.32, 0.008]} />
                  <meshStandardMaterial color="#845432" roughness={0.55} />
                </mesh>
                {/* Metallic handle */}
                <mesh position={[width - frameT * 2 - 0.09, -0.08, 0.04]}>
                  <boxGeometry args={[0.11, 0.025, 0.04]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
};
