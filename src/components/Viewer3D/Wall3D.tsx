import React, { useMemo } from 'react';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';
import type { LightingMood, Opening, Wall } from '../../types/floorplan';
import { wallAngle, wallLength } from '../../utils/geometry';
import { getFabricPbrSet, getPbrTextureSet, getWallPlasterSet } from './textures';

interface Wall3DProps {
  wall: Wall;
  openings: Opening[];
  isSelected: boolean;
  selectedOpeningId: string | null;
  wallCutaway: boolean;
  transparentWalls: boolean;
  wallOpacity: number;
  lightingMood?: LightingMood;
  onSelectWall: (id: string) => void;
  onSelectOpening: (id: string) => void;
}

export const Wall3D: React.FC<Wall3DProps> = ({
  wall,
  openings,
  isSelected,
  selectedOpeningId,
  wallCutaway,
  transparentWalls,
  wallOpacity,
  lightingMood = 'day',
  onSelectWall,
  onSelectOpening,
}) => {
  const length = wallLength(wall);
  const angle = wallAngle(wall);
  const height = wallCutaway ? Math.min(wall.height, 1.05) : wall.height;
  const thickness = wall.thickness;

  const plasterPbr = useMemo(
    () => getWallPlasterSet(Math.max(0.4, length * 0.28), Math.max(0.4, height * 0.28)),
    [length, height],
  );
  const woodPbr = useMemo(() => getPbrTextureSet('wood-walnut', 0.8, 1.4), []);
  const curtainPbr = useMemo(() => getFabricPbrSet(2, 3), []);

  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(length, 0);
    shape.lineTo(length, height);
    shape.lineTo(0, height);
    shape.closePath();

    for (const op of openings) {
      const center = op.position * length;
      const halfW = Math.min(op.width / 2, length / 2 - 0.1);
      const left = Math.max(0.06, center - halfW);
      const right = Math.min(length - 0.06, center + halfW);
      const bottom = Math.max(0.005, op.sillHeight);
      const maxOpH = op.type.startsWith('door') ? Math.min(op.height, 2.2) : op.height;
      const top = Math.min(height - 0.06, bottom + maxOpH);

      if (right - left > 0.12 && top - bottom > 0.15) {
        const hole = new THREE.Path();
        hole.moveTo(left, bottom);
        hole.lineTo(right, bottom);
        hole.lineTo(right, top);
        hole.lineTo(left, top);
        hole.closePath();
        shape.holes.push(hole);
      }
    }

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: false,
    });
    extrude.translate(0, 0, -thickness / 2);
    extrude.computeVertexNormals();
    return extrude;
  }, [length, height, thickness, openings]);

  if (length < 0.05) return null;

  const exteriorHex = wall.exteriorColor || wall.color || '#f2efe9';
  const interiorHex = wall.color || '#f2efe9';
  const displayColor = isSelected ? '#93c5fd' : exteriorHex;
  const isGhost = transparentWalls;
  const opacityVal = isGhost ? Math.max(0.04, wallOpacity / 100) : 1;
  const isEvening = lightingMood === 'evening';

  return (
    <group position={[wall.start.x, 0, wall.start.y]} rotation={[0, -angle, 0]}>
      {/* Main architectural wall with real Poly Haven plaster PBR */}
      <mesh
        geometry={geometry}
        castShadow={!isGhost}
        receiveShadow
        onClick={(e) => {
          if (e.delta > 5) return;
          e.stopPropagation();
          onSelectWall(wall.id);
        }}
      >
        <meshStandardMaterial
          key={isGhost ? 'ghost' : 'solid'}
          map={isGhost ? null : plasterPbr.map}
          normalMap={isGhost ? null : plasterPbr.normalMap}
          normalScale={new THREE.Vector2(0.45, 0.45)}
          roughnessMap={isGhost ? null : plasterPbr.roughnessMap}
          color={displayColor}
          roughness={0.86}
          metalness={0.02}
          transparent={isGhost}
          opacity={opacityVal}
          depthWrite={!isGhost}
        />
        {isGhost && <Edges threshold={15} color="#64748b" />}
      </mesh>

      {/* Interior paint face overlay if interior color differs from exterior color */}
      {!isGhost && interiorHex.toLowerCase() !== exteriorHex.toLowerCase() && openings.length === 0 && (
        <mesh position={[length / 2, height / 2, -thickness / 2 - 0.004]} receiveShadow>
          <planeGeometry args={[Math.max(0.1, length - 0.02), Math.max(0.1, height - 0.02)]} />
          <meshStandardMaterial
            map={plasterPbr.map}
            normalMap={plasterPbr.normalMap}
            normalScale={new THREE.Vector2(0.35, 0.35)}
            color={interiorHex}
            roughness={0.88}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Architectural timber baseboard skirting */}
      {!isGhost && (
        <mesh position={[length / 2, 0.055, 0]} receiveShadow>
          <boxGeometry args={[length, 0.11, thickness + 0.018]} />
          <meshStandardMaterial color="#d9d3c9" roughness={0.62} />
        </mesh>
      )}

      {/* Cutaway top cap */}
      {wallCutaway && !isGhost && (
        <mesh position={[length / 2, height + 0.006, 0]}>
          <boxGeometry args={[length, 0.012, thickness + 0.004]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
        </mesh>
      )}

      {/* Openings (real depth, mullions, curtains, wood-grain paneled doors) */}
      {openings.map((op) => {
        const cx = op.position * length;
        const isDoor = op.type.startsWith('door');
        const effectiveOpH = isDoor ? Math.min(op.height, 2.18) : op.height;
        const opH = Math.min(effectiveOpH, height - op.sillHeight - 0.04);
        if (opH <= 0.15) return null;
        const cy = op.sillHeight + opH / 2;
        const opSelected = selectedOpeningId === op.id;

        const frameColor = opSelected
          ? '#2563eb'
          : op.type === 'door-steel'
            ? '#334155'
            : op.type === 'door-sliding'
              ? '#1e293b'
              : isDoor
                ? '#5c3c24'
                : '#222933';

        const frameDepth = thickness + 0.045;
        const frameThick = 0.055;

        return (
          <group
            key={op.id}
            position={[cx, cy, 0]}
            onClick={(e) => {
              if (e.delta > 5) return;
              e.stopPropagation();
              onSelectOpening(op.id);
            }}
          >
            {/* Deep outer jambs & header */}
            <mesh position={[-op.width / 2 + frameThick / 2, 0, 0]} castShadow>
              <boxGeometry args={[frameThick, opH, frameDepth]} />
              <meshStandardMaterial color={frameColor} roughness={0.35} metalness={isDoor ? 0.12 : 0.65} />
            </mesh>
            <mesh position={[op.width / 2 - frameThick / 2, 0, 0]} castShadow>
              <boxGeometry args={[frameThick, opH, frameDepth]} />
              <meshStandardMaterial color={frameColor} roughness={0.35} metalness={isDoor ? 0.12 : 0.65} />
            </mesh>
            <mesh position={[0, opH / 2 - frameThick / 2, 0]} castShadow>
              <boxGeometry args={[op.width, frameThick, frameDepth]} />
              <meshStandardMaterial color={frameColor} roughness={0.35} metalness={isDoor ? 0.12 : 0.65} />
            </mesh>

            {isDoor ? (
              <group>
                {/* Threshold sill */}
                <mesh position={[0, -opH / 2 + 0.015, 0]} receiveShadow>
                  <boxGeometry args={[op.width + 0.04, 0.03, frameDepth + 0.02]} />
                  <meshStandardMaterial color="#8d877f" roughness={0.45} />
                </mesh>

                {op.type === 'door-sliding' ? (
                  <>
                    {/* Sliding Xingfa glass door */}
                    {[-1, 1].map((side) => (
                      <group key={side} position={[side * (op.width * 0.23), 0, side * 0.022]}>
                        <mesh>
                          <boxGeometry args={[op.width * 0.47, opH - 0.08, 0.038]} />
                          <meshStandardMaterial color="#1f2937" metalness={0.68} roughness={0.3} />
                        </mesh>
                        <mesh position={[0, 0, 0]}>
                          <boxGeometry args={[op.width * 0.39, opH - 0.2, 0.018]} />
                          <meshPhysicalMaterial
                            color={isEvening ? '#fef3c7' : '#b8d8e8'}
                            transparent
                            opacity={0.45}
                            roughness={0.05}
                            metalness={0.18}
                            clearcoat={1}
                            envMapIntensity={1.8}
                          />
                        </mesh>
                      </group>
                    ))}
                  </>
                ) : (
                  <group
                    position={[-op.width / 2 + 0.06, 0, op.flip ? -0.02 : 0.02]}
                    rotation={[0, op.flip ? -0.22 : 0.22, 0]}
                  >
                    {/* Real wood-grain paneled door leaf */}
                    <mesh position={[op.width / 2 - 0.06, 0, 0]} castShadow receiveShadow>
                      <boxGeometry args={[op.width - 0.11, opH - 0.06, 0.045]} />
                      <meshStandardMaterial
                        map={op.type === 'door-steel' ? null : woodPbr.map}
                        normalMap={op.type === 'door-steel' ? null : woodPbr.normalMap}
                        normalScale={new THREE.Vector2(0.4, 0.4)}
                        color={op.type === 'door-steel' ? '#475569' : '#c79a6b'}
                        roughness={op.type === 'door-steel' ? 0.36 : 0.52}
                        metalness={op.type === 'door-steel' ? 0.55 : 0.06}
                      />
                    </mesh>

                    {/* 3D framed raised/recessed decorative door panels on BOTH faces */}
                    {[-0.026, 0.026].map((fz, fi) => (
                      <group key={fi} position={[op.width / 2 - 0.06, 0, fz]}>
                        {[-0.44, 0.36].map((py, idx) => (
                          <group key={idx} position={[0, py, 0]}>
                            {/* Outer bevel molding frame */}
                            <mesh>
                              <boxGeometry args={[op.width * 0.68, opH * 0.31, 0.008]} />
                              <meshStandardMaterial
                                color={op.type === 'door-steel' ? '#1e293b' : '#5a3820'}
                                roughness={0.48}
                              />
                            </mesh>
                            {/* Inner raised wood panel */}
                            <mesh position={[0, 0, fz > 0 ? 0.004 : -0.004]}>
                              <boxGeometry args={[op.width * 0.56, opH * 0.24, 0.008]} />
                              <meshStandardMaterial
                                map={op.type === 'door-steel' ? null : woodPbr.map}
                                color={op.type === 'door-steel' ? '#334155' : '#b88655'}
                                roughness={0.45}
                              />
                            </mesh>
                          </group>
                        ))}
                      </group>
                    ))}

                    {/* Frosted architectural glass vertical sidelight on glass-wood & double doors */}
                    {(op.type === 'door-glass-wood' || op.type === 'door-double') && (
                      <mesh position={[op.width / 2 - 0.06, 0.1, 0]}>
                        <boxGeometry args={[op.width * 0.24, opH * 0.64, 0.052]} />
                        <meshPhysicalMaterial
                          color="#dbeafe"
                          transparent
                          opacity={0.58}
                          roughness={0.12}
                          clearcoat={1}
                        />
                      </mesh>
                    )}

                    {/* Brushed stainless vertical pull handle (both sides) */}
                    {[-0.042, 0.042].map((hz, hi) => (
                      <group key={hi} position={[op.width - 0.2, -0.05, hz]}>
                        <mesh>
                          <cylinderGeometry args={[0.011, 0.011, 0.36, 12]} />
                          <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.18} />
                        </mesh>
                        <mesh position={[0, 0.12, -Math.sign(hz) * 0.018]} rotation={[Math.PI / 2, 0, 0]}>
                          <cylinderGeometry args={[0.008, 0.008, 0.036, 8]} />
                          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
                        </mesh>
                        <mesh position={[0, -0.12, -Math.sign(hz) * 0.018]} rotation={[Math.PI / 2, 0, 0]}>
                          <cylinderGeometry args={[0.008, 0.008, 0.036, 8]} />
                          <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
                        </mesh>
                      </group>
                    ))}
                  </group>
                )}
              </group>
            ) : (
              <group>
                {/* Protruding stone windowsill */}
                <mesh position={[0, -opH / 2 + 0.025, 0]} castShadow receiveShadow>
                  <boxGeometry args={[op.width + 0.12, 0.055, frameDepth + 0.08]} />
                  <meshStandardMaterial color="#d8d4cc" roughness={0.5} />
                </mesh>

                {/* Inner sash mullions (vertical + horizontal dividers) */}
                <mesh position={[0, 0, 0]}>
                  <boxGeometry args={[0.036, opH - 0.08, 0.05]} />
                  <meshStandardMaterial color={frameColor} metalness={0.68} roughness={0.3} />
                </mesh>
                {op.width > 1.5 && (
                  <>
                    <mesh position={[-op.width * 0.25, 0, 0]}>
                      <boxGeometry args={[0.028, opH - 0.08, 0.045]} />
                      <meshStandardMaterial color={frameColor} metalness={0.68} roughness={0.3} />
                    </mesh>
                    <mesh position={[op.width * 0.25, 0, 0]}>
                      <boxGeometry args={[0.028, opH - 0.08, 0.045]} />
                      <meshStandardMaterial color={frameColor} metalness={0.68} roughness={0.3} />
                    </mesh>
                  </>
                )}
                <mesh position={[0, opH * 0.22, 0]}>
                  <boxGeometry args={[op.width - 0.08, 0.028, 0.045]} />
                  <meshStandardMaterial color={frameColor} metalness={0.68} roughness={0.3} />
                </mesh>

                {/* High-reflection architectural glass */}
                <mesh position={[0, 0, 0]}>
                  <boxGeometry args={[op.width - 0.1, opH - 0.1, 0.016]} />
                  <meshPhysicalMaterial
                    color={isEvening ? '#fde68a' : '#a7cbe0'}
                    emissive={isEvening ? '#f59e0b' : '#000000'}
                    emissiveIntensity={isEvening ? 0.22 : 0}
                    transparent
                    opacity={isEvening ? 0.58 : 0.42}
                    roughness={0.04}
                    metalness={0.22}
                    clearcoat={1}
                    clearcoatRoughness={0.05}
                    envMapIntensity={2.0}
                  />
                </mesh>

                {/* Soft pleated interior fabric curtains on left & right edges */}
                {!isGhost && (
                  <>
                    <mesh position={[-op.width * 0.36, 0, -thickness * 0.42]}>
                      <boxGeometry args={[op.width * 0.2, opH - 0.08, 0.025]} />
                      <meshStandardMaterial
                        map={curtainPbr.map}
                        normalMap={curtainPbr.normalMap}
                        color="#f5f0e8"
                        roughness={0.92}
                        transparent
                        opacity={0.82}
                      />
                    </mesh>
                    <mesh position={[op.width * 0.36, 0, -thickness * 0.42]}>
                      <boxGeometry args={[op.width * 0.2, opH - 0.08, 0.025]} />
                      <meshStandardMaterial
                        map={curtainPbr.map}
                        normalMap={curtainPbr.normalMap}
                        color="#f5f0e8"
                        roughness={0.92}
                        transparent
                        opacity={0.82}
                      />
                    </mesh>
                  </>
                )}
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
};
