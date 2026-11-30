import React, { useMemo } from 'react';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';
import type { Opening, Wall } from '../../types/floorplan';
import { wallAngle, wallLength } from '../../utils/geometry';
import { getStuccoBumpTexture } from './textures';

interface Wall3DProps {
  wall: Wall;
  openings: Opening[];
  isSelected: boolean;
  wallCutaway: boolean;
  transparentWalls: boolean;
  wallOpacity: number;
  onSelectWall: (id: string) => void;
  onSelectOpening: (id: string) => void;
}

export const Wall3D: React.FC<Wall3DProps> = ({
  wall,
  openings,
  isSelected,
  wallCutaway,
  transparentWalls,
  wallOpacity,
  onSelectWall,
  onSelectOpening,
}) => {
  const length = wallLength(wall);
  const angle = wallAngle(wall);
  const effectiveHeight = wallCutaway ? Math.min(wall.height, 1.15) : wall.height;
  const stuccoBump = useMemo(() => getStuccoBumpTexture(), []);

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
    geom.translate(0, 0, -wall.thickness / 2);
    geom.computeVertexNormals();

    return { wallGeometry: geom, clampedOpenings: validOpenings };
  }, [length, effectiveHeight, wall.thickness, openings]);

  if (length < 0.05) return null;

  const frameDepth = wall.thickness + 0.035;
  const opacityVal = transparentWalls ? Math.max(0.04, wallOpacity / 100) : 1;
  const isGhost = transparentWalls && opacityVal < 0.98;
  const displayColor = isSelected ? '#c7d2fe' : wall.exteriorColor || wall.color;

  return (
    <group position={[wall.start.x, 0, wall.start.y]} rotation={[0, -angle, 0]}>
      {/* Main Architectural Wall Mesh */}
      <mesh
        geometry={wallGeometry}
        castShadow={!isGhost}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectWall(wall.id);
        }}
      >
        <meshStandardMaterial
          key={isGhost ? 'ghost' : 'solid'}
          color={displayColor}
          bumpMap={stuccoBump}
          bumpScale={0.012}
          roughness={0.86}
          metalness={0.02}
          transparent={isGhost}
          opacity={opacityVal}
          depthWrite={!isGhost}
        />
        {isGhost && <Edges threshold={15} color="#64748b" />}
      </mesh>

      {/* Interior paint face overlay if interior color differs from exterior color */}
      {!isGhost &&
        wall.exteriorColor &&
        wall.exteriorColor.toLowerCase() !== wall.color.toLowerCase() && (
          <mesh position={[length / 2, effectiveHeight / 2, wall.thickness / 2 + 0.002]} receiveShadow>
            <planeGeometry args={[length - 0.02, effectiveHeight - 0.02]} />
            <meshStandardMaterial
              color={wall.color}
              bumpMap={stuccoBump}
              bumpScale={0.008}
              roughness={0.88}
            />
          </mesh>
        )}

      {/* Subtle wooden baseboard trim along floor line */}
      {!isGhost && clampedOpenings.every((c) => c.bottom > 0.1) && (
        <mesh position={[length / 2, 0.05, 0]} receiveShadow>
          <boxGeometry args={[length, 0.1, wall.thickness + 0.018]} />
          <meshStandardMaterial color="#e5e0d8" roughness={0.55} />
        </mesh>
      )}

      {/* Top cap trim in cutaway mode */}
      {wallCutaway && !isGhost && (
        <mesh position={[length / 2, effectiveHeight + 0.008, 0]} receiveShadow>
          <boxGeometry args={[length, 0.018, wall.thickness + 0.012]} />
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
              {/* Dark Xingfa aluminum outer frame */}
              <mesh position={[0, height / 2 - frameT / 2, 0]} castShadow={!isGhost}>
                <boxGeometry args={[width, frameT, frameDepth]} />
                <meshStandardMaterial color="#272f3b" roughness={0.35} metalness={0.55} />
              </mesh>
              {/* Stone/concrete protruding sill */}
              <mesh position={[0, -height / 2 + frameT / 2, 0]} castShadow={!isGhost}>
                <boxGeometry args={[width + 0.08, frameT * 1.2, frameDepth + 0.08]} />
                <meshStandardMaterial color="#e5e2dc" roughness={0.45} />
              </mesh>
              <mesh position={[-width / 2 + frameT / 2, 0, 0]} castShadow={!isGhost}>
                <boxGeometry args={[frameT, height, frameDepth]} />
                <meshStandardMaterial color="#272f3b" roughness={0.35} metalness={0.55} />
              </mesh>
              <mesh position={[width / 2 - frameT / 2, 0, 0]} castShadow={!isGhost}>
                <boxGeometry args={[frameT, height, frameDepth]} />
                <meshStandardMaterial color="#272f3b" roughness={0.35} metalness={0.55} />
              </mesh>
              {/* Center mullion */}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[0.032, height - frameT * 2, frameDepth * 0.55]} />
                <meshStandardMaterial color="#272f3b" roughness={0.35} metalness={0.55} />
              </mesh>
              {op.type === 'window-wide' && (
                <>
                  <mesh position={[-width * 0.25, 0, 0]}>
                    <boxGeometry args={[0.025, height - frameT * 2, frameDepth * 0.45]} />
                    <meshStandardMaterial color="#272f3b" roughness={0.35} metalness={0.55} />
                  </mesh>
                  <mesh position={[width * 0.25, 0, 0]}>
                    <boxGeometry args={[0.025, height - frameT * 2, frameDepth * 0.45]} />
                    <meshStandardMaterial color="#272f3b" roughness={0.35} metalness={0.55} />
                  </mesh>
                </>
              )}
              {op.type === 'window-arch' && (
                <mesh position={[0, height * 0.26, 0]}>
                  <boxGeometry args={[width - frameT * 2, 0.028, frameDepth * 0.45]} />
                  <meshStandardMaterial color="#272f3b" roughness={0.35} metalness={0.55} />
                </mesh>
              )}
              {/* Reflective architectural glass */}
              <mesh>
                <boxGeometry args={[width - frameT * 2, height - frameT * 2, 0.016]} />
                <meshPhysicalMaterial
                  color="#cfe7f5"
                  transparent
                  opacity={0.34}
                  roughness={0.05}
                  metalness={0.18}
                  reflectivity={0.9}
                />
              </mesh>
            </group>
          );
        }

        // Door frame colors by door type
        const doorFrameColor =
          op.type === 'door-sliding'
            ? '#272f3b'
            : op.type === 'door-steel'
              ? '#4a3525'
              : op.type === 'door-arch'
                ? '#f0ebe2'
                : '#634129';
        const doorLeafColor =
          op.type === 'door-steel'
            ? '#5c3c24'
            : op.type === 'door-arch'
              ? '#784f30'
              : '#875734';

        return (
          <group
            key={op.id}
            position={[cx, cy, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelectOpening(op.id);
            }}
          >
            {/* Door header & jambs */}
            <mesh position={[0, height / 2 - frameT / 2, 0]} castShadow={!isGhost}>
              <boxGeometry args={[width + 0.04, frameT, frameDepth]} />
              <meshStandardMaterial color={doorFrameColor} roughness={0.48} />
            </mesh>
            <mesh position={[-width / 2 + frameT / 2, 0, 0]} castShadow={!isGhost}>
              <boxGeometry args={[frameT, height, frameDepth]} />
              <meshStandardMaterial color={doorFrameColor} roughness={0.48} />
            </mesh>
            <mesh position={[width / 2 - frameT / 2, 0, 0]} castShadow={!isGhost}>
              <boxGeometry args={[frameT, height, frameDepth]} />
              <meshStandardMaterial color={doorFrameColor} roughness={0.48} />
            </mesh>

            {op.type === 'door-sliding' ? (
              <>
                <group position={[-width * 0.22, -0.02, -0.02]}>
                  <mesh castShadow={!isGhost}>
                    <boxGeometry args={[width * 0.48, height - frameT, 0.032]} />
                    <meshPhysicalMaterial color="#cfe7f5" transparent opacity={0.38} roughness={0.06} metalness={0.15} />
                  </mesh>
                  <mesh position={[width * 0.2, 0, 0.024]}>
                    <boxGeometry args={[0.025, 0.3, 0.024]} />
                    <meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.22} />
                  </mesh>
                </group>
                <group position={[width * 0.22, -0.02, 0.02]}>
                  <mesh castShadow={!isGhost}>
                    <boxGeometry args={[width * 0.48, height - frameT, 0.032]} />
                    <meshPhysicalMaterial color="#cfe7f5" transparent opacity={0.38} roughness={0.06} metalness={0.15} />
                  </mesh>
                  <mesh position={[-width * 0.2, 0, 0.024]}>
                    <boxGeometry args={[0.025, 0.3, 0.024]} />
                    <meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.22} />
                  </mesh>
                </group>
              </>
            ) : op.type === 'door-double' || op.type === 'door-arch' ? (
              <>
                {/* Double wood / neoclassical main doors */}
                <group
                  position={[-width / 2 + frameT, 0, 0]}
                  rotation={[0, op.flip ? 0.16 : -0.16, 0]}
                >
                  <mesh position={[(width - frameT * 2) / 4, -frameT / 2, 0]} castShadow={!isGhost}>
                    <boxGeometry args={[(width - frameT * 2) / 2 - 0.01, height - frameT, 0.048]} />
                    <meshStandardMaterial color={doorLeafColor} roughness={0.46} />
                  </mesh>
                  <mesh position={[(width - frameT * 2) / 2 - 0.08, -0.06, 0.042]}>
                    <boxGeometry args={[0.024, 0.22, 0.038]} />
                    <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.2} />
                  </mesh>
                </group>
                <group
                  position={[width / 2 - frameT, 0, 0]}
                  rotation={[0, op.flip ? -0.16 : 0.16, 0]}
                >
                  <mesh position={[-(width - frameT * 2) / 4, -frameT / 2, 0]} castShadow={!isGhost}>
                    <boxGeometry args={[(width - frameT * 2) / 2 - 0.01, height - frameT, 0.048]} />
                    <meshStandardMaterial color={doorLeafColor} roughness={0.46} />
                  </mesh>
                  <mesh position={[-(width - frameT * 2) / 2 + 0.08, -0.06, 0.042]}>
                    <boxGeometry args={[0.024, 0.22, 0.038]} />
                    <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.2} />
                  </mesh>
                </group>
              </>
            ) : (
              /* Single door (standard / glass-wood / steel) */
              <group
                position={[-width / 2 + frameT, 0, 0]}
                rotation={[0, op.flip ? 0.28 : -0.28, 0]}
              >
                <mesh
                  position={[(width - frameT * 2) / 2, -frameT / 2, 0]}
                  castShadow={!isGhost}
                  receiveShadow
                >
                  <boxGeometry args={[width - frameT * 2, height - frameT, 0.045]} />
                  <meshStandardMaterial color={doorLeafColor} roughness={0.48} />
                </mesh>
                {op.type === 'door-glass-wood' ? (
                  <mesh position={[(width - frameT * 2) / 2, 0.18, 0.024]}>
                    <boxGeometry args={[(width - frameT * 2) * 0.58, height * 0.48, 0.012]} />
                    <meshPhysicalMaterial color="#cfe7f5" transparent opacity={0.55} roughness={0.08} />
                  </mesh>
                ) : (
                  <mesh position={[(width - frameT * 2) / 2, 0.22, 0.025]}>
                    <boxGeometry args={[(width - frameT * 2) * 0.64, height * 0.32, 0.008]} />
                    <meshStandardMaterial color="#6e472b" roughness={0.52} />
                  </mesh>
                )}
                <mesh position={[width - frameT * 2 - 0.09, -0.08, 0.04]}>
                  <boxGeometry args={[0.12, 0.024, 0.04]} />
                  <meshStandardMaterial
                    color={op.type === 'door-steel' ? '#d4af37' : '#cbd5e1'}
                    metalness={0.85}
                    roughness={0.2}
                  />
                </mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
};
