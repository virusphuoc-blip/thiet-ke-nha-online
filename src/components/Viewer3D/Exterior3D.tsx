import React, { useMemo } from 'react';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';
import { DEFAULT_WALL_HEIGHT } from '../../constants/app';
import type { GateType, HouseSpecs, LightingMood } from '../../types/floorplan';
import { getFloorTexture, getRoofTexture, getStuccoBumpTexture } from './textures';

interface Exterior3DProps {
  specs: HouseSpecs;
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    centerX: number;
    centerY: number;
    width: number;
    height: number;
  };
  showRoof: boolean;
  wallCutaway: boolean;
  transparentWalls: boolean;
  wallOpacity: number;
  lightingMood: LightingMood;
}

const GateModel3D: React.FC<{
  gateType: GateType;
  gateColor: string;
  width: number;
  height: number;
}> = ({ gateType, gateColor, width, height }) => {
  const half = width / 2;

  switch (gateType) {
    case 'inox': {
      const bars = 9;
      return (
        <group>
          {/* Outer Inox frame */}
          <mesh position={[0, height - 0.04, 0]} castShadow>
            <boxGeometry args={[width, 0.06, 0.05]} />
            <meshStandardMaterial color="#d6dce3" metalness={0.9} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.1, 0]} castShadow>
            <boxGeometry args={[width, 0.06, 0.05]} />
            <meshStandardMaterial color="#d6dce3" metalness={0.9} roughness={0.18} />
          </mesh>
          {Array.from({ length: bars }).map((_, i) => {
            const y = 0.24 + (i * (height - 0.36)) / (bars - 1);
            return (
              <mesh key={i} position={[0, y, 0]} castShadow>
                <boxGeometry args={[width - 0.08, 0.032, 0.032]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.92} roughness={0.15} />
              </mesh>
            );
          })}
        </group>
      );
    }

    case 'wood-slat': {
      const slats = 14;
      return (
        <group>
          {/* Matte black steel perimeter frame */}
          <mesh position={[0, height - 0.04, 0]} castShadow>
            <boxGeometry args={[width, 0.07, 0.06]} />
            <meshStandardMaterial color="#1f242b" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[width, 0.07, 0.06]} />
            <meshStandardMaterial color="#1f242b" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[-half + 0.03, height / 2, 0]} castShadow>
            <boxGeometry args={[0.06, height, 0.06]} />
            <meshStandardMaterial color="#1f242b" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[half - 0.03, height / 2, 0]} castShadow>
            <boxGeometry args={[0.06, height, 0.06]} />
            <meshStandardMaterial color="#1f242b" metalness={0.5} roughness={0.4} />
          </mesh>
          {/* Warm wood-plastic vertical slats */}
          {Array.from({ length: slats }).map((_, i) => {
            const x = -half + 0.14 + (i * (width - 0.28)) / (slats - 1);
            return (
              <mesh key={i} position={[x, height / 2, 0]} castShadow>
                <boxGeometry args={[0.12, height - 0.16, 0.032]} />
                <meshStandardMaterial color="#9a6b43" roughness={0.58} />
              </mesh>
            );
          })}
        </group>
      );
    }

    case 'cast-aluminum': {
      const pickets = 13;
      return (
        <group>
          {/* Solid lower panel */}
          <mesh position={[0, height * 0.28, 0]} castShadow>
            <boxGeometry args={[width - 0.06, height * 0.44, 0.045]} />
            <meshStandardMaterial color={gateColor} metalness={0.78} roughness={0.32} />
          </mesh>
          {/* Decorative bronze emblem */}
          <mesh position={[-half * 0.45, height * 0.28, 0.03]}>
            <cylinderGeometry args={[0.18, 0.18, 0.02, 16]} />
            <meshStandardMaterial color="#c49a45" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[half * 0.45, height * 0.28, 0.03]}>
            <cylinderGeometry args={[0.18, 0.18, 0.02, 16]} />
            <meshStandardMaterial color="#c49a45" metalness={0.85} roughness={0.22} />
          </mesh>
          {/* Ornate arched top spears */}
          {Array.from({ length: pickets }).map((_, i) => {
            const t = i / (pickets - 1);
            const x = -half + 0.12 + t * (width - 0.24);
            const archBoost = Math.sin(t * Math.PI) * 0.42;
            const ph = height * 0.52 + archBoost;
            return (
              <mesh key={i} position={[x, height * 0.48 + ph / 2 - 0.1, 0]} castShadow>
                <cylinderGeometry args={[0.016, 0.022, ph, 8]} />
                <meshStandardMaterial color="#b3893b" metalness={0.82} roughness={0.28} />
              </mesh>
            );
          })}
        </group>
      );
    }

    case 'sliding-modern': {
      const louvers = 10;
      return (
        <group>
          {/* Bottom steel track */}
          <mesh position={[0, 0.02, 0.05]}>
            <boxGeometry args={[width + 1.2, 0.03, 0.06]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Main sliding leaf frame */}
          <mesh position={[0, height / 2, 0]} castShadow>
            <boxGeometry args={[width, height - 0.08, 0.055]} />
            <meshStandardMaterial color={gateColor} metalness={0.45} roughness={0.45} />
          </mesh>
          {/* Horizontal recessed accent louvers */}
          {Array.from({ length: louvers }).map((_, i) => {
            const y = 0.22 + (i * (height - 0.4)) / (louvers - 1);
            return (
              <mesh key={i} position={[0, y, 0.032]}>
                <boxGeometry args={[width - 0.24, 0.04, 0.012]} />
                <meshStandardMaterial color="#94a3b8" metalness={0.65} roughness={0.3} />
              </mesh>
            );
          })}
        </group>
      );
    }

    case 'art-iron': {
      const pickets = 15;
      return (
        <group>
          <mesh position={[0, height - 0.05, 0]} castShadow>
            <boxGeometry args={[width, 0.055, 0.045]} />
            <meshStandardMaterial color={gateColor} metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[width, 0.26, 0.04]} />
            <meshStandardMaterial color={gateColor} metalness={0.65} roughness={0.35} />
          </mesh>
          {Array.from({ length: pickets }).map((_, i) => {
            const x = -half + 0.1 + (i * (width - 0.2)) / (pickets - 1);
            return (
              <group key={i}>
                <mesh position={[x, height / 2, 0]} castShadow>
                  <boxGeometry args={[0.024, height - 0.12, 0.024]} />
                  <meshStandardMaterial color={gateColor} metalness={0.65} roughness={0.35} />
                </mesh>
                <mesh position={[x, height + 0.04, 0]}>
                  <coneGeometry args={[0.026, 0.09, 6]} />
                  <meshStandardMaterial color="#c49a45" metalness={0.85} roughness={0.22} />
                </mesh>
              </group>
            );
          })}
        </group>
      );
    }

    default: {
      // double-modern minimalist
      return (
        <group>
          {[-1, 1].map((side) => (
            <group key={side} position={[side * (half / 2 + 0.02), height / 2, 0]}>
              <mesh castShadow>
                <boxGeometry args={[half - 0.08, height - 0.1, 0.05]} />
                <meshStandardMaterial color={gateColor} metalness={0.45} roughness={0.42} />
              </mesh>
              {/* Frosted glass vertical accent slot */}
              <mesh position={[-side * (half * 0.25), 0, 0.028]}>
                <boxGeometry args={[0.14, height * 0.72, 0.012]} />
                <meshPhysicalMaterial color="#cfe7f5" transparent opacity={0.45} roughness={0.1} />
              </mesh>
            </group>
          ))}
        </group>
      );
    }
  }
};

export const Exterior3D: React.FC<Exterior3DProps> = ({
  specs,
  bounds,
  showRoof,
  wallCutaway,
  transparentWalls,
  wallOpacity,
  lightingMood,
}) => {
  const grassTex = useMemo(() => getFloorTexture('grass'), []);
  const stoneTex = useMemo(() => getFloorTexture('stone-paver'), []);
  const stuccoBump = useMemo(() => getStuccoBumpTexture(), []);
  const roofTex = useMemo(
    () => getRoofTexture(specs.roofType, specs.roofColor),
    [specs.roofType, specs.roofColor],
  );

  const bw = Math.max(3, bounds.width);
  const bd = Math.max(3, bounds.height);
  const cx = bounds.centerX;
  const cy = bounds.centerY;

  const landW = Math.max(bw + 1.2, specs.landWidth);
  const landD = Math.max(bd + 2.0, specs.landDepth);
  // Place building slightly toward the back so there is a realistic front yard & driveway
  const frontYard = Math.max(1.2, (landD - bd) * 0.68);
  const backYard = Math.max(0.6, landD - bd - frontYard);
  const landCenterZ = cy + (frontYard - backYard) / 2;
  const frontFenceZ = bounds.maxY + frontYard;
  const backFenceZ = bounds.minY - backYard;

  const floors = Math.max(1, Math.min(5, specs.floors));
  const floorH = DEFAULT_WALL_HEIGHT;
  const roofBaseY = floors * floorH;

  const isGhost = transparentWalls && wallOpacity < 98;
  const ghostOpacity = Math.max(0.05, wallOpacity / 100);
  const upperFloorsVisible = !wallCutaway;
  const renderRoof = showRoof && !wallCutaway;

  const gateWidth = Math.min(3.4, Math.max(2.2, landW * 0.34));
  const fenceH = 1.65;
  const pillarH = 2.05;
  const isEvening = lightingMood === 'evening';

  // Custom triangular gable geometry for Mái Thái
  const thaiRoofGeom = useMemo(() => {
    const overhang = 0.65;
    const rw = bw + overhang * 2;
    const rd = bd + overhang * 2;
    const ridgeH = Math.min(3.1, Math.max(1.8, rw * 0.28));

    const shape = new THREE.Shape();
    shape.moveTo(-rw / 2, 0);
    shape.lineTo(rw / 2, 0);
    shape.lineTo(0, ridgeH);
    shape.closePath();

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: rd,
      bevelEnabled: false,
    });
    geom.translate(0, 0, -rd / 2);
    geom.computeVertexNormals();
    return { geom, rw, rd, ridgeH };
  }, [bw, bd]);

  return (
    <group>
      {/* ==================== LAND PLOT: LAWN & DRIVEWAY ==================== */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[cx, 0.004, landCenterZ]}
        receiveShadow
      >
        <planeGeometry args={[landW, landD]} />
        <meshStandardMaterial map={grassTex} roughness={0.94} />
      </mesh>

      {/* Architectural stone paved front driveway & porch apron */}
      <mesh
        position={[cx, 0.015, bounds.maxY + frontYard / 2]}
        receiveShadow
      >
        <boxGeometry args={[Math.min(landW - 0.6, Math.max(gateWidth + 1.2, bw * 0.72)), 0.03, frontYard + 0.3]} />
        <meshStandardMaterial map={stoneTex} roughness={0.78} />
      </mesh>

      {/* Raised concrete foundation plinth around house */}
      <mesh position={[cx, 0.06, cy]} receiveShadow castShadow>
        <boxGeometry args={[bw + 0.4, 0.12, bd + 0.4]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.82} />
      </mesh>

      {/* Front entrance stone steps */}
      <mesh position={[cx, 0.06, bounds.maxY + 0.45]} receiveShadow castShadow>
        <boxGeometry args={[2.2, 0.12, 0.65]} />
        <meshStandardMaterial color="#cfd5dc" roughness={0.7} />
      </mesh>

      {/* ==================== UPPER FLOORS (Floors 2..N) ==================== */}
      {upperFloorsVisible &&
        Array.from({ length: floors - 1 }).map((_, idx) => {
          const floorIndex = idx + 1;
          const yBase = floorIndex * floorH;
          const isNeoclassical = specs.style === 'neoclassical';
          const isModern = specs.style === 'modern' || specs.style === 'minimalist';
          const windowCols = Math.max(2, Math.min(4, Math.floor(bw / 2.6)));

          return (
            <group key={floorIndex} position={[cx, yBase, cy]}>
              {/* Floor concrete slab overhang / architectural cornice */}
              <mesh position={[0, 0.08, 0]} castShadow={!isGhost} receiveShadow>
                <boxGeometry args={[bw + 0.36, 0.18, bd + 0.36]} />
                <meshStandardMaterial
                  key={isGhost ? 'ghost' : 'solid'}
                  color={isNeoclassical ? '#f4efe4' : '#e2dfd8'}
                  roughness={0.72}
                  transparent={isGhost}
                  opacity={isGhost ? ghostOpacity : 1}
                  depthWrite={!isGhost}
                />
              </mesh>

              {/* Upper floor exterior wall shell */}
              <mesh position={[0, floorH / 2 + 0.05, 0]} castShadow={!isGhost} receiveShadow>
                <boxGeometry args={[bw - 0.04, floorH - 0.1, bd - 0.04]} />
                <meshStandardMaterial
                  key={isGhost ? 'ghost' : 'solid'}
                  color={specs.exteriorWallColor}
                  bumpMap={stuccoBump}
                  bumpScale={0.012}
                  roughness={0.86}
                  transparent={isGhost}
                  opacity={isGhost ? ghostOpacity : 1}
                  depthWrite={!isGhost}
                />
                {isGhost && <Edges threshold={15} color="#64748b" />}
              </mesh>

              {/* Architectural facade windows on front (+Z) and sides */}
              {!isGhost &&
                Array.from({ length: windowCols }).map((__, wi) => {
                  const wx =
                    windowCols === 1
                      ? 0
                      : -bw * 0.32 + (wi * (bw * 0.64)) / (windowCols - 1);
                  const winW = Math.min(1.6, (bw * 0.55) / windowCols);
                  return (
                    <group key={wi} position={[wx, floorH * 0.54, bd / 2 + 0.01]}>
                      {/* Dark aluminum frame */}
                      <mesh>
                        <boxGeometry args={[winW + 0.12, 1.65, 0.08]} />
                        <meshStandardMaterial color="#272f3b" metalness={0.5} roughness={0.35} />
                      </mesh>
                      {/* Reflective glass */}
                      <mesh position={[0, 0, 0.03]}>
                        <boxGeometry args={[winW, 1.52, 0.03]} />
                        <meshPhysicalMaterial
                          color={isEvening ? '#fde68a' : '#9cc5de'}
                          emissive={isEvening ? '#f59e0b' : '#000000'}
                          emissiveIntensity={isEvening ? 0.55 : 0}
                          roughness={0.06}
                          metalness={0.25}
                        />
                      </mesh>
                    </group>
                  );
                })}

              {/* Front Balcony with tempered glass balustrade */}
              {!isGhost && (
                <group position={[0, 0.12, bd / 2 + 0.55]}>
                  {/* Balcony floor slab */}
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[bw * 0.76, 0.14, 1.1]} />
                    <meshStandardMaterial color="#d8d4cc" roughness={0.68} />
                  </mesh>
                  {/* Tempered glass railing */}
                  <mesh position={[0, 0.52, 0.52]}>
                    <boxGeometry args={[bw * 0.74, 0.92, 0.028]} />
                    <meshPhysicalMaterial
                      color="#cfe7f5"
                      transparent
                      opacity={0.38}
                      roughness={0.06}
                      metalness={0.2}
                    />
                  </mesh>
                  {/* Handrail cap */}
                  <mesh position={[0, 0.99, 0.52]}>
                    <boxGeometry args={[bw * 0.76, 0.04, 0.06]} />
                    <meshStandardMaterial
                      color={isNeoclassical ? '#b89758' : '#272f3b'}
                      metalness={0.7}
                      roughness={0.25}
                    />
                  </mesh>
                </group>
              )}

              {/* Modern vertical wood-slat sun louvers */}
              {!isGhost && isModern && (
                <group position={[bw / 2 - 0.45, floorH * 0.52, bd / 2 + 0.12]}>
                  {[0, 1, 2, 3, 4].map((li) => (
                    <mesh key={li} position={[li * 0.14 - 0.28, 0, 0]} castShadow>
                      <boxGeometry args={[0.045, floorH - 0.3, 0.12]} />
                      <meshStandardMaterial color="#8c5e38" roughness={0.55} />
                    </mesh>
                  ))}
                </group>
              )}

              {/* Neoclassical corner pilasters */}
              {!isGhost && isNeoclassical && (
                <>
                  {[-bw / 2 + 0.18, bw / 2 - 0.18].map((px, pi) => (
                    <mesh key={pi} position={[px, floorH / 2, bd / 2 + 0.06]} castShadow>
                      <boxGeometry args={[0.32, floorH, 0.14]} />
                      <meshStandardMaterial color="#f5f0e6" roughness={0.65} />
                    </mesh>
                  ))}
                </>
              )}
            </group>
          );
        })}

      {/* ==================== 6 REAL 3D ARCHITECTURAL ROOFS ==================== */}
      {renderRoof && (
        <group position={[cx, roofBaseY, cy]}>
          {specs.roofType === 'flat' && (
            <group>
              {/* Main concrete roof slab with crisp soffit overhang */}
              <mesh position={[0, 0.14, 0]} castShadow={!isGhost} receiveShadow>
                <boxGeometry args={[bw + 0.75, 0.24, bd + 0.75]} />
                <meshStandardMaterial
                  key={isGhost ? 'ghost' : 'solid'}
                  map={roofTex}
                  roughness={0.72}
                  transparent={isGhost}
                  opacity={isGhost ? ghostOpacity : 1}
                  depthWrite={!isGhost}
                />
              </mesh>
              {/* Parapet walls */}
              <mesh position={[0, 0.44, -bd / 2 - 0.25]} castShadow={!isGhost}>
                <boxGeometry args={[bw + 0.75, 0.42, 0.18]} />
                <meshStandardMaterial color={specs.exteriorWallColor} roughness={0.82} transparent={isGhost} opacity={isGhost ? ghostOpacity : 1} />
              </mesh>
              <mesh position={[0, 0.44, bd / 2 + 0.25]} castShadow={!isGhost}>
                <boxGeometry args={[bw + 0.75, 0.42, 0.18]} />
                <meshStandardMaterial color={specs.exteriorWallColor} roughness={0.82} transparent={isGhost} opacity={isGhost ? ghostOpacity : 1} />
              </mesh>
              {/* Architectural skylight */}
              {!isGhost && (
                <mesh position={[0, 0.32, 0]}>
                  <boxGeometry args={[bw * 0.28, 0.14, bd * 0.22]} />
                  <meshPhysicalMaterial color="#cfe7f5" transparent opacity={0.55} roughness={0.08} />
                </mesh>
              )}
            </group>
          )}

          {specs.roofType === 'thai' && (
            <group>
              {/* Crisp white eaves fascia */}
              <mesh position={[0, 0.05, 0]} castShadow={!isGhost}>
                <boxGeometry args={[bw + 1.32, 0.14, bd + 1.32]} />
                <meshStandardMaterial color="#f0ede7" roughness={0.65} transparent={isGhost} opacity={isGhost ? ghostOpacity : 1} />
              </mesh>
              {/* Steep Thai pitched roof */}
              <mesh
                geometry={thaiRoofGeom.geom}
                position={[0, 0.1, 0]}
                castShadow={!isGhost}
                receiveShadow
              >
                <meshStandardMaterial
                  key={isGhost ? 'ghost' : 'solid'}
                  map={roofTex}
                  roughness={0.62}
                  transparent={isGhost}
                  opacity={isGhost ? ghostOpacity : 1}
                  depthWrite={!isGhost}
                />
              </mesh>
              {/* Ridge beam cap */}
              <mesh position={[0, thaiRoofGeom.ridgeH + 0.12, 0]}>
                <boxGeometry args={[0.24, 0.14, thaiRoofGeom.rd + 0.1]} />
                <meshStandardMaterial color={specs.roofColor} roughness={0.5} />
              </mesh>
            </group>
          )}

          {specs.roofType === 'japanese' && (
            <group>
              {/* Wide elegant Japanese overhang soffit */}
              <mesh position={[0, 0.06, 0]} castShadow={!isGhost}>
                <boxGeometry args={[bw + 1.5, 0.14, bd + 1.5]} />
                <meshStandardMaterial color="#ebe7df" roughness={0.68} transparent={isGhost} opacity={isGhost ? ghostOpacity : 1} />
              </mesh>
              {/* Low-slope 4-sided hipped roof */}
              <mesh
                position={[0, 1.02, 0]}
                rotation={[0, Math.PI / 4, 0]}
                scale={[bw + 1.4, 1.85, bd + 1.4]}
                castShadow={!isGhost}
                receiveShadow
              >
                <coneGeometry args={[0.72, 1, 4]} />
                <meshStandardMaterial
                  key={isGhost ? 'ghost' : 'solid'}
                  map={roofTex}
                  roughness={0.65}
                  transparent={isGhost}
                  opacity={isGhost ? ghostOpacity : 1}
                  depthWrite={!isGhost}
                />
              </mesh>
            </group>
          )}

          {specs.roofType === 'shed' && (
            <group>
              {/* Sloped architectural mono-pitch roof */}
              <mesh
                position={[0, 0.85, 0]}
                rotation={[0, 0, -0.14]}
                castShadow={!isGhost}
                receiveShadow
              >
                <boxGeometry args={[bw + 1.2, 0.22, bd + 1.0]} />
                <meshStandardMaterial
                  key={isGhost ? 'ghost' : 'solid'}
                  map={roofTex}
                  roughness={0.58}
                  transparent={isGhost}
                  opacity={isGhost ? ghostOpacity : 1}
                  depthWrite={!isGhost}
                />
              </mesh>
              {/* Clerestory glass strip on high side */}
              {!isGhost && (
                <mesh position={[-bw / 2 + 0.06, 0.42, 0]}>
                  <boxGeometry args={[0.08, 0.84, bd - 0.2]} />
                  <meshPhysicalMaterial color="#cfe7f5" transparent opacity={0.45} roughness={0.08} />
                </mesh>
              )}
            </group>
          )}

          {specs.roofType === 'mansard' && (
            <group>
              {/* Grand Neoclassical cornice molding */}
              <mesh position={[0, 0.1, 0]} castShadow={!isGhost}>
                <boxGeometry args={[bw + 0.9, 0.22, bd + 0.9]} />
                <meshStandardMaterial color="#f5f0e6" roughness={0.6} transparent={isGhost} opacity={isGhost ? ghostOpacity : 1} />
              </mesh>
              {/* Trapezoidal Mansard roof body */}
              <mesh
                position={[0, 1.05, 0]}
                rotation={[0, Math.PI / 4, 0]}
                scale={[bw + 0.5, 1.75, bd + 0.5]}
                castShadow={!isGhost}
                receiveShadow
              >
                <cylinderGeometry args={[0.52, 0.72, 1, 4]} />
                <meshStandardMaterial
                  key={isGhost ? 'ghost' : 'solid'}
                  map={roofTex}
                  roughness={0.55}
                  transparent={isGhost}
                  opacity={isGhost ? ghostOpacity : 1}
                  depthWrite={!isGhost}
                />
              </mesh>
              {/* Decorative front dormer windows */}
              {!isGhost &&
                [-bw * 0.22, bw * 0.22].map((dx, di) => (
                  <group key={di} position={[dx, 0.95, bd / 2 + 0.05]}>
                    <mesh castShadow>
                      <boxGeometry args={[0.92, 1.05, 0.42]} />
                      <meshStandardMaterial color="#f5f0e6" roughness={0.65} />
                    </mesh>
                    <mesh position={[0, 0, 0.22]}>
                      <boxGeometry args={[0.64, 0.78, 0.03]} />
                      <meshPhysicalMaterial color="#9cc5de" roughness={0.08} metalness={0.2} />
                    </mesh>
                  </group>
                ))}
            </group>
          )}

          {specs.roofType === 'metal' && (
            <group>
              <mesh
                position={[0, 0.55, 0]}
                rotation={[0.09, 0, 0]}
                castShadow={!isGhost}
                receiveShadow
              >
                <boxGeometry args={[bw + 0.9, 0.12, bd + 1.0]} />
                <meshStandardMaterial
                  key={isGhost ? 'ghost' : 'solid'}
                  map={roofTex}
                  metalness={0.48}
                  roughness={0.42}
                  transparent={isGhost}
                  opacity={isGhost ? ghostOpacity : 1}
                  depthWrite={!isGhost}
                />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* ==================== PERIMETER FENCE & 6+ REAL 3D GATES ==================== */}
      {specs.hasFence && (
        <group>
          {/* Back fence */}
          <mesh position={[cx, fenceH / 2, backFenceZ]} castShadow receiveShadow>
            <boxGeometry args={[landW, fenceH, 0.16]} />
            <meshStandardMaterial color={specs.fenceColor} bumpMap={stuccoBump} bumpScale={0.01} roughness={0.85} />
          </mesh>
          {/* Left fence */}
          <mesh position={[cx - landW / 2, fenceH / 2, landCenterZ]} castShadow receiveShadow>
            <boxGeometry args={[0.16, fenceH, landD]} />
            <meshStandardMaterial color={specs.fenceColor} bumpMap={stuccoBump} bumpScale={0.01} roughness={0.85} />
          </mesh>
          {/* Right fence */}
          <mesh position={[cx + landW / 2, fenceH / 2, landCenterZ]} castShadow receiveShadow>
            <boxGeometry args={[0.16, fenceH, landD]} />
            <meshStandardMaterial color={specs.fenceColor} bumpMap={stuccoBump} bumpScale={0.01} roughness={0.85} />
          </mesh>

          {/* Front fence left & right segments leaving gap for gate */}
          {landW - gateWidth > 0.8 && (
            <>
              <mesh
                position={[cx - gateWidth / 2 - (landW - gateWidth) / 4, fenceH / 2, frontFenceZ]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[(landW - gateWidth) / 2, fenceH, 0.18]} />
                <meshStandardMaterial color={specs.fenceColor} bumpMap={stuccoBump} bumpScale={0.01} roughness={0.85} />
              </mesh>
              <mesh
                position={[cx + gateWidth / 2 + (landW - gateWidth) / 4, fenceH / 2, frontFenceZ]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[(landW - gateWidth) / 2, fenceH, 0.18]} />
                <meshStandardMaterial color={specs.fenceColor} bumpMap={stuccoBump} bumpScale={0.01} roughness={0.85} />
              </mesh>
            </>
          )}

          {/* Gate Pillars + Pillar Caps + Warm LED Pillar Lamps */}
          {[-gateWidth / 2 - 0.18, gateWidth / 2 + 0.18].map((px, idx) => (
            <group key={idx} position={[cx + px, 0, frontFenceZ]}>
              <mesh position={[0, pillarH / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.38, pillarH, 0.38]} />
                <meshStandardMaterial color={specs.fenceColor} bumpMap={stuccoBump} bumpScale={0.01} roughness={0.78} />
              </mesh>
              <mesh position={[0, pillarH + 0.04, 0]} castShadow>
                <boxGeometry args={[0.46, 0.08, 0.46]} />
                <meshStandardMaterial color="#475569" roughness={0.5} />
              </mesh>
              {/* Warm LED pillar light */}
              <mesh position={[0, pillarH + 0.18, 0]}>
                <boxGeometry args={[0.2, 0.22, 0.2]} />
                <meshStandardMaterial
                  color="#fef3c7"
                  emissive="#fbbf24"
                  emissiveIntensity={isEvening ? 1.8 : 0.35}
                />
              </mesh>
            </group>
          ))}

          {/* Selected 3D Gate Model */}
          <group position={[cx, 0, frontFenceZ]}>
            <GateModel3D
              gateType={specs.gateType}
              gateColor={specs.gateColor}
              width={gateWidth}
              height={1.85}
            />
          </group>
        </group>
      )}
    </group>
  );
};
