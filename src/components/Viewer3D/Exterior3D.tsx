import React, { useMemo } from 'react';
import { Edges } from '@react-three/drei';
import * as THREE from 'three';
import type { HouseSpecs, LightingMood } from '../../types/floorplan';
import {
  getAsphaltPbrSet,
  getFabricPbrSet,
  getFloorPbrSet,
  getGrassPbrSet,
  getPbrTextureSet,
  getPoolWaterTexture,
  getRoofPbrSet,
  getStonePaverPbrSet,
  getWallPlasterSet,
  getWallStoneSet,
} from './textures';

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

/** Realistic multi-branch architectural tree with real PBR foliage & bark textures */
export const RealisticTree: React.FC<{ position: [number, number, number]; scale?: number }> = ({
  position,
  scale = 1,
}) => {
  const foliagePbr = useMemo(() => getGrassPbrSet(2.2, 2.2), []);
  const barkPbr = useMemo(() => getPbrTextureSet('wood-walnut', 1.2, 2.5), []);

  const leafClusters: Array<{ pos: [number, number, number]; scale: [number, number, number]; color: string }> = [
    { pos: [0, 3.15, 0], scale: [1.05, 0.78, 1.0], color: '#7db06a' },
    { pos: [-0.62, 2.78, 0.36], scale: [0.82, 0.64, 0.78], color: '#8cc074' },
    { pos: [0.68, 2.68, -0.25], scale: [0.88, 0.66, 0.82], color: '#6b9d58' },
    { pos: [0.2, 2.95, 0.58], scale: [0.76, 0.6, 0.74], color: '#96c97d' },
    { pos: [-0.36, 2.52, -0.58], scale: [0.78, 0.6, 0.76], color: '#649352' },
    { pos: [0.48, 3.3, 0.25], scale: [0.68, 0.54, 0.66], color: '#9fd085' },
    { pos: [-0.46, 3.2, -0.2], scale: [0.66, 0.52, 0.64], color: '#83b56e' },
    { pos: [-0.82, 2.4, -0.12], scale: [0.64, 0.5, 0.62], color: '#74a660' },
    { pos: [0.84, 2.38, 0.28], scale: [0.66, 0.52, 0.64], color: '#88ba72' },
    { pos: [0.05, 3.58, -0.04], scale: [0.6, 0.46, 0.58], color: '#a9d88e' },
    { pos: [-0.18, 2.65, 0.22], scale: [0.72, 0.56, 0.7], color: '#78aa65' },
    { pos: [0.32, 2.55, -0.42], scale: [0.7, 0.54, 0.68], color: '#6d9d5a' },
  ];

  return (
    <group position={position} scale={scale}>
      {/* Soil/stone tree ring */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[0.56, 0.62, 0.08, 16]} />
        <meshStandardMaterial color="#5c4b3b" roughness={0.95} />
      </mesh>
      {/* Tapered organic main trunk */}
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.1, 0.19, 2.1, 12]} />
        <meshStandardMaterial
          map={barkPbr.map}
          normalMap={barkPbr.normalMap}
          color="#7c634f"
          roughness={0.92}
        />
      </mesh>
      {/* Forking structural branches */}
      <mesh position={[-0.28, 2.1, 0.14]} rotation={[0.25, 0, 0.58]} castShadow>
        <cylinderGeometry args={[0.045, 0.085, 1.15, 8]} />
        <meshStandardMaterial map={barkPbr.map} color="#6f5845" roughness={0.94} />
      </mesh>
      <mesh position={[0.3, 2.05, -0.12]} rotation={[-0.22, 0, -0.55]} castShadow>
        <cylinderGeometry args={[0.045, 0.085, 1.15, 8]} />
        <meshStandardMaterial map={barkPbr.map} color="#6f5845" roughness={0.94} />
      </mesh>
      <mesh position={[0.06, 2.18, 0.24]} rotation={[0.52, 0, -0.15]} castShadow>
        <cylinderGeometry args={[0.04, 0.075, 0.95, 8]} />
        <meshStandardMaterial map={barkPbr.map} color="#6f5845" roughness={0.94} />
      </mesh>
      <mesh position={[-0.12, 2.15, -0.26]} rotation={[-0.48, 0, 0.2]} castShadow>
        <cylinderGeometry args={[0.04, 0.075, 0.95, 8]} />
        <meshStandardMaterial map={barkPbr.map} color="#6f5845" roughness={0.94} />
      </mesh>
      {/* Smooth multi-layered botanical foliage crown with real PBR texture */}
      {leafClusters.map((c, idx) => (
        <mesh key={idx} position={c.pos} scale={c.scale} castShadow receiveShadow>
          <sphereGeometry args={[0.72, 16, 12]} />
          <meshStandardMaterial
            map={foliagePbr.map}
            normalMap={foliagePbr.normalMap}
            normalScale={new THREE.Vector2(1.1, 1.1)}
            color={c.color}
            roughness={0.86}
          />
        </mesh>
      ))}
    </group>
  );
};

/** Detailed gate models for all 8 v4 gate styles */
const GateModel: React.FC<{
  gateType: HouseSpecs['gateType'];
  gateColor: string;
  width: number;
  height: number;
}> = ({ gateType, gateColor, width, height }) => {
  const halfW = width / 2;
  const leafW = halfW - 0.05;
  const woodPbr = useMemo(() => getPbrTextureSet('wood-walnut', 0.8, 1.4), []);

  const renderLeaf = (side: -1 | 1) => {
    const cx = side * (leafW / 2 + 0.025);
    const isInox = gateType === 'inox';
    const isCast = gateType === 'cast-aluminum' || gateType === 'villa-arched';
    const metalness = isInox ? 0.94 : isCast ? 0.78 : 0.65;
    const roughness = isInox ? 0.16 : isCast ? 0.3 : 0.38;

    return (
      <group key={side} position={[cx, height / 2, 0]}>
        {/* Outer steel frame */}
        <mesh position={[0, height / 2 - 0.045, 0]} castShadow>
          <boxGeometry args={[leafW, 0.09, 0.065]} />
          <meshStandardMaterial color={gateColor} metalness={metalness} roughness={roughness} />
        </mesh>
        <mesh position={[0, -height / 2 + 0.05, 0]} castShadow>
          <boxGeometry args={[leafW, 0.1, 0.065]} />
          <meshStandardMaterial color={gateColor} metalness={metalness} roughness={roughness} />
        </mesh>
        <mesh position={[-leafW / 2 + 0.04, 0, 0]} castShadow>
          <boxGeometry args={[0.08, height, 0.065]} />
          <meshStandardMaterial color={gateColor} metalness={metalness} roughness={roughness} />
        </mesh>
        <mesh position={[leafW / 2 - 0.04, 0, 0]} castShadow>
          <boxGeometry args={[0.08, height, 0.065]} />
          <meshStandardMaterial color={gateColor} metalness={metalness} roughness={roughness} />
        </mesh>

        {gateType === 'wood-slat' &&
          Array.from({ length: 8 }).map((_, i) => {
            const x = -leafW / 2 + 0.14 + (i * (leafW - 0.28)) / 7;
            return (
              <mesh key={i} position={[x, 0, 0]} castShadow>
                <boxGeometry args={[0.095, height - 0.18, 0.032]} />
                <meshStandardMaterial
                  map={woodPbr.map}
                  normalMap={woodPbr.normalMap}
                  color="#c28d5b"
                  roughness={0.55}
                />
              </mesh>
            );
          })}

        {gateType === 'inox' &&
          Array.from({ length: 10 }).map((_, i) => {
            const y = -height / 2 + 0.16 + (i * (height - 0.32)) / 9;
            return (
              <mesh key={i} position={[0, y, 0]} castShadow>
                <boxGeometry args={[leafW - 0.14, 0.032, 0.035]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.96} roughness={0.14} />
              </mesh>
            );
          })}

        {(gateType === 'art-iron' || gateType === 'villa-arched') && (
          <>
            {Array.from({ length: 8 }).map((_, i) => {
              const x = -leafW / 2 + 0.14 + (i * (leafW - 0.28)) / 7;
              return (
                <group key={i} position={[x, 0, 0]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.015, 0.015, height - 0.14, 8]} />
                    <meshStandardMaterial color={gateColor} metalness={0.82} roughness={0.28} />
                  </mesh>
                  <mesh position={[0, height / 2 + 0.06, 0]}>
                    <coneGeometry args={[0.032, 0.13, 6]} />
                    <meshStandardMaterial color="#d4af37" metalness={0.88} roughness={0.22} />
                  </mesh>
                </group>
              );
            })}
            <mesh position={[0, 0.08, 0]}>
              <torusGeometry args={[Math.min(leafW * 0.26, 0.32), 0.02, 10, 24]} />
              <meshStandardMaterial color="#c9a24b" metalness={0.86} roughness={0.25} />
            </mesh>
          </>
        )}

        {gateType === 'cast-aluminum' && (
          <>
            <mesh position={[0, -height * 0.12, 0]} castShadow>
              <boxGeometry args={[leafW - 0.14, height * 0.62, 0.032]} />
              <meshStandardMaterial color={gateColor} metalness={0.8} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.08, 0.024]}>
              <torusGeometry args={[Math.min(leafW * 0.28, 0.34), 0.026, 12, 24]} />
              <meshStandardMaterial color="#c8a253" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh position={[0, height / 2 + 0.16, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.18, 0.18, leafW * 0.68, 12, 1, false, 0, Math.PI]} />
              <meshStandardMaterial color="#b38d42" metalness={0.85} roughness={0.26} />
            </mesh>
          </>
        )}

        {(gateType === 'double-modern' || gateType === 'sliding-modern' || gateType === 'cnc-laser') && (
          <>
            <mesh position={[0, -height * 0.15, 0]} castShadow>
              <boxGeometry args={[leafW - 0.14, height * 0.52, 0.03]} />
              <meshStandardMaterial color={gateColor} metalness={0.62} roughness={0.38} />
            </mesh>
            {Array.from({ length: 5 }).map((_, i) => (
              <mesh key={i} position={[0, height * 0.16 + i * 0.13, 0]} castShadow>
                <boxGeometry args={[leafW - 0.14, 0.032, 0.034]} />
                <meshStandardMaterial
                  color={gateType === 'cnc-laser' ? '#d4af37' : '#334155'}
                  metalness={0.78}
                  roughness={0.26}
                />
              </mesh>
            ))}
          </>
        )}
      </group>
    );
  };

  return (
    <group>
      {gateType === 'sliding-modern' && (
        <mesh position={[0, 0.015, 0]}>
          <boxGeometry args={[width + 1.8, 0.03, 0.08]} />
          <meshStandardMaterial color="#64748b" metalness={0.82} roughness={0.26} />
        </mesh>
      )}
      {renderLeaf(-1)}
      {renderLeaf(1)}
    </group>
  );
};

/** Architectural roof with visible Poly Haven roof tiles, fascia, soffit, eaves gutters & ridge caps */
const ArchitecturalRoof: React.FC<{
  specs: HouseSpecs;
  cx: number;
  cy: number;
  bw: number;
  bd: number;
  roofBaseY: number;
  isGhost: boolean;
  ghostOpacity: number;
}> = ({ specs, cx, cy, bw, bd, roofBaseY, isGhost, ghostOpacity }) => {
  const roofPbr = useMemo(
    () =>
      getRoofPbrSet(
        specs.roofType,
        Math.max(3.2, bw * 0.42),
        Math.max(2.4, bd * 0.35),
      ),
    [specs.roofType, bw, bd],
  );
  const woodDeckPbr = useMemo(() => getPbrTextureSet('wood-decking', 3, 2), []);

  const overhang = specs.roofType === 'japanese' ? 0.78 : specs.roofType === 'thai' ? 0.62 : 0.38;
  const rw = bw + overhang * 2;
  const rd = bd + overhang * 2;
  const ridgeColor = '#2a3038';
  const gutterColor = '#334155';

  // Thai gable roof — realistic ~25° Vietnamese proportion (NOT giant tent!)
  const thaiHeight = Math.min(2.15, Math.max(1.35, rw * 0.19));
  const thaiGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-rw / 2, 0);
    shape.lineTo(0, thaiHeight);
    shape.lineTo(rw / 2, 0);
    shape.closePath();
    const geom = new THREE.ExtrudeGeometry(shape, { depth: rd, bevelEnabled: false });
    geom.translate(0, 0, -rd / 2);
    geom.computeVertexNormals();
    return geom;
  }, [rw, rd, thaiHeight]);

  // Shed roof
  const shedGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-rw / 2, 0.15);
    shape.lineTo(rw / 2, 1.45);
    shape.lineTo(rw / 2, 1.15);
    shape.lineTo(-rw / 2, -0.05);
    shape.closePath();
    const geom = new THREE.ExtrudeGeometry(shape, { depth: rd, bevelEnabled: false });
    geom.translate(0, 0, -rd / 2);
    geom.computeVertexNormals();
    return geom;
  }, [rw, rd]);

  return (
    <group position={[cx, roofBaseY, cy]}>
      {/* White overhanging soffit + fascia trim under pitched roofs */}
      {specs.roofType !== 'flat' && (
        <mesh position={[0, -0.06, 0]} castShadow={!isGhost} receiveShadow>
          <boxGeometry args={[rw + 0.08, 0.14, rd + 0.08]} />
          <meshStandardMaterial
            key={isGhost ? 'ghost' : 'solid'}
            color="#f1efe9"
            roughness={0.68}
            transparent={isGhost}
            opacity={isGhost ? ghostOpacity : 1}
            depthWrite={!isGhost}
          />
        </mesh>
      )}

      {/* Rain gutters along left/right eaves for pitched roofs */}
      {!isGhost && specs.roofType !== 'flat' && (
        <>
          <mesh position={[-rw / 2 - 0.05, -0.08, 0]} castShadow>
            <boxGeometry args={[0.1, 0.1, rd + 0.14]} />
            <meshStandardMaterial color={gutterColor} metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[rw / 2 + 0.05, -0.08, 0]} castShadow>
            <boxGeometry args={[0.1, 0.1, rd + 0.14]} />
            <meshStandardMaterial color={gutterColor} metalness={0.6} roughness={0.35} />
          </mesh>
        </>
      )}

      {specs.roofType === 'flat' && (
        <group>
          {/* Waterproof concrete roof deck with real texture */}
          <mesh position={[0, 0.1, 0]} castShadow={!isGhost} receiveShadow>
            <boxGeometry args={[rw, 0.22, rd]} />
            <meshStandardMaterial
              key={isGhost ? 'ghost' : 'solid'}
              map={isGhost ? null : roofPbr.map}
              normalMap={isGhost ? null : roofPbr.normalMap}
              color={specs.roofColor}
              roughness={0.74}
              transparent={isGhost}
              opacity={isGhost ? ghostOpacity : 1}
              depthWrite={!isGhost}
            />
          </mesh>
          {/* Architectural parapet walls with stone coping */}
          {[
            [0, 0.42, rd / 2 - 0.1, rw, 0.46, 0.2],
            [0, 0.42, -rd / 2 + 0.1, rw, 0.46, 0.2],
            [-rw / 2 + 0.1, 0.42, 0, 0.2, 0.46, rd - 0.4],
            [rw / 2 - 0.1, 0.42, 0, 0.2, 0.46, rd - 0.4],
          ].map(([x, y, z, w, h, d], idx) => (
            <group key={idx}>
              <mesh position={[x, y, z]} castShadow={!isGhost} receiveShadow>
                <boxGeometry args={[w, h, d]} />
                <meshStandardMaterial color={specs.exteriorWallColor} roughness={0.8} />
              </mesh>
              <mesh position={[x, y + h / 2 + 0.025, z]}>
                <boxGeometry args={[w + 0.05, 0.05, d + 0.05]} />
                <meshStandardMaterial color="#475569" roughness={0.48} metalness={0.3} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {specs.roofType === 'thai' && (
        <group>
          <mesh geometry={thaiGeometry} castShadow={!isGhost} receiveShadow>
            <meshStandardMaterial
              key={isGhost ? 'ghost' : 'solid'}
              map={isGhost ? null : roofPbr.map}
              normalMap={isGhost ? null : roofPbr.normalMap}
              normalScale={new THREE.Vector2(1.1, 1.1)}
              roughnessMap={isGhost ? null : roofPbr.roughnessMap}
              color={specs.roofColor}
              roughness={0.62}
              transparent={isGhost}
              opacity={isGhost ? ghostOpacity : 1}
              depthWrite={!isGhost}
            />
          </mesh>
          {/* Semicircular ridge cap beam along top peak */}
          <mesh position={[0, thaiHeight + 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow={!isGhost}>
            <cylinderGeometry args={[0.11, 0.11, rd + 0.18, 12]} />
            <meshStandardMaterial color={ridgeColor} roughness={0.5} />
          </mesh>
          {/* Decorative slatted gable vent & timber trim on front (+Z) */}
          {!isGhost && (
            <group position={[0, thaiHeight * 0.45, rd / 2 + 0.02]}>
              <mesh>
                <boxGeometry args={[1.35, 0.52, 0.06]} />
                <meshStandardMaterial color="#f5f2eb" roughness={0.7} />
              </mesh>
              {[-0.16, -0.05, 0.06, 0.17].map((ly, i) => (
                <mesh key={i} position={[0, ly, 0.035]}>
                  <boxGeometry args={[1.18, 0.05, 0.04]} />
                  <meshStandardMaterial color="#5c3c24" roughness={0.6} />
                </mesh>
              ))}
            </group>
          )}
        </group>
      )}

      {specs.roofType === 'japanese' && (
        <group>
          {/* 4-way hipped Japanese roof with real tile PBR */}
          <mesh
            position={[0, 0.92, 0]}
            rotation={[0, Math.PI / 4, 0]}
            scale={[rw / Math.SQRT2, 1, rd / Math.SQRT2]}
            castShadow={!isGhost}
            receiveShadow
          >
            <coneGeometry args={[1, 1.85, 4]} />
            <meshStandardMaterial
              key={isGhost ? 'ghost' : 'solid'}
              map={isGhost ? null : roofPbr.map}
              normalMap={isGhost ? null : roofPbr.normalMap}
              normalScale={new THREE.Vector2(1.0, 1.0)}
              color={specs.roofColor}
              roughness={0.64}
              transparent={isGhost}
              opacity={isGhost ? ghostOpacity : 1}
              depthWrite={!isGhost}
            />
          </mesh>
          {/* Top ridge ornament */}
          <mesh position={[0, 1.85, 0]} castShadow={!isGhost}>
            <boxGeometry args={[0.42, 0.12, 0.42]} />
            <meshStandardMaterial color={ridgeColor} roughness={0.48} />
          </mesh>
        </group>
      )}

      {specs.roofType === 'shed' && (
        <mesh geometry={shedGeometry} castShadow={!isGhost} receiveShadow>
          <meshStandardMaterial
            key={isGhost ? 'ghost' : 'solid'}
            map={isGhost ? null : roofPbr.map}
            normalMap={isGhost ? null : roofPbr.normalMap}
            normalScale={new THREE.Vector2(0.95, 0.95)}
            color={specs.roofColor}
            roughness={0.56}
            transparent={isGhost}
            opacity={isGhost ? ghostOpacity : 1}
            depthWrite={!isGhost}
          />
        </mesh>
      )}

      {specs.roofType === 'mansard' && (
        <group>
          <mesh
            position={[0, 0.9, 0]}
            rotation={[0, Math.PI / 4, 0]}
            scale={[rw / Math.SQRT2, 1, rd / Math.SQRT2]}
            castShadow={!isGhost}
            receiveShadow
          >
            <cylinderGeometry args={[0.72, 1, 1.8, 4]} />
            <meshStandardMaterial
              key={isGhost ? 'ghost' : 'solid'}
              map={isGhost ? null : roofPbr.map}
              normalMap={isGhost ? null : roofPbr.normalMap}
              normalScale={new THREE.Vector2(0.95, 0.95)}
              color={specs.roofColor}
              roughness={0.55}
              transparent={isGhost}
              opacity={isGhost ? ghostOpacity : 1}
              depthWrite={!isGhost}
            />
          </mesh>
          {/* Framed neoclassical dormer windows on front */}
          {!isGhost &&
            [-bw * 0.24, bw * 0.24].map((dx, i) => (
              <group key={i} position={[dx, 0.85, rd * 0.43]}>
                <mesh castShadow>
                  <boxGeometry args={[0.92, 1.05, 0.48]} />
                  <meshStandardMaterial color="#f6f2e9" roughness={0.7} />
                </mesh>
                <mesh position={[0, 0, 0.25]}>
                  <boxGeometry args={[0.66, 0.78, 0.04]} />
                  <meshPhysicalMaterial color="#a7cbe0" roughness={0.05} metalness={0.2} clearcoat={1} />
                </mesh>
              </group>
            ))}
        </group>
      )}

      {specs.roofType === 'metal' && (
        <group position={[0, 0.48, 0]} rotation={[0, 0, 0.08]}>
          <mesh castShadow={!isGhost} receiveShadow>
            <boxGeometry args={[rw + 0.2, 0.14, rd + 0.1]} />
            <meshStandardMaterial
              key={isGhost ? 'ghost' : 'solid'}
              map={isGhost ? null : roofPbr.map}
              normalMap={isGhost ? null : roofPbr.normalMap}
              normalScale={new THREE.Vector2(1.0, 1.0)}
              color={specs.roofColor}
              metalness={0.52}
              roughness={0.4}
              transparent={isGhost}
              opacity={isGhost ? ghostOpacity : 1}
              depthWrite={!isGhost}
            />
          </mesh>
        </group>
      )}

      {/* v4 Optional Skylight (Giếng trời kính) */}
      {specs.hasSkylight && !isGhost && (
        <group position={[0, specs.roofType === 'flat' ? 0.36 : 1.1, 0]}>
          <mesh castShadow>
            <boxGeometry args={[2.1, 0.26, 1.5]} />
            <meshStandardMaterial color="#1f2937" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <boxGeometry args={[1.9, 0.05, 1.3]} />
            <meshPhysicalMaterial
              color="#bae6fd"
              transparent
              opacity={0.55}
              roughness={0.05}
              clearcoat={1}
            />
          </mesh>
        </group>
      )}

      {/* v4 Optional Rooftop Terrace with wood pergola & planters */}
      {specs.hasRooftopTerrace && specs.roofType === 'flat' && !isGhost && (
        <group position={[0, 0.24, 0]}>
          <mesh position={[0, 0.03, 0]} receiveShadow>
            <boxGeometry args={[bw * 0.85, 0.06, bd * 0.72]} />
            <meshStandardMaterial map={woodDeckPbr.map} normalMap={woodDeckPbr.normalMap} roughness={0.62} />
          </mesh>
          {/* Steel pergola frame */}
          {[
            [-bw * 0.34, 1.15, -bd * 0.22],
            [bw * 0.34, 1.15, -bd * 0.22],
            [-bw * 0.34, 1.15, bd * 0.22],
            [bw * 0.34, 1.15, bd * 0.22],
          ].map(([px, py, pz], i) => (
            <mesh key={i} position={[px, py, pz]} castShadow>
              <boxGeometry args={[0.1, 2.2, 0.1]} />
              <meshStandardMaterial color="#272f3b" metalness={0.65} roughness={0.35} />
            </mesh>
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <mesh key={i} position={[0, 2.25, -bd * 0.2 + (i * bd * 0.4) / 5]} castShadow>
              <boxGeometry args={[bw * 0.72, 0.08, 0.1]} />
              <meshStandardMaterial color="#7a5236" roughness={0.6} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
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
  const plasterPbr = useMemo(() => getWallPlasterSet(1.6, 1.0), []);
  const stonePbr = useMemo(() => getWallStoneSet(2.2, 0.8), []);
  const grassPbr = useMemo(() => getGrassPbrSet(7, 7), []);
  const paverPbr = useMemo(
    () =>
      specs.yardMaterial
        ? getFloorPbrSet(specs.yardMaterial)
        : getStonePaverPbrSet(4.5, 4.5),
    [specs.yardMaterial],
  );
  const asphaltPbr = useMemo(() => getAsphaltPbrSet(10, 2), []);
  const woodLouverPbr = useMemo(() => getPbrTextureSet('wood-walnut', 0.6, 1.8), []);
  const curtainPbr = useMemo(() => getFabricPbrSet(1.5, 2.2), []);
  const poolWaterTex = useMemo(() => getPoolWaterTexture(), []);

  const cx = bounds.centerX;
  const cy = bounds.centerY;
  const bw = Math.max(4, bounds.width);
  const bd = Math.max(4, bounds.height);

  const landW = Math.max(specs.landWidth, bw + 3.2);
  const landD = Math.max(specs.landDepth, bd + 5.2);
  const yardFrontZ = bounds.maxY + Math.max(3.6, (landD - bd) * 0.68);
  const yardBackZ = bounds.minY - Math.max(1.4, (landD - bd) * 0.32);
  const yardCenterZ = (yardFrontZ + yardBackZ) / 2;
  const actualLandD = yardFrontZ - yardBackZ;

  const floorH = 2.9;
  const floors = Math.max(1, Math.min(5, Math.round(specs.floors || 1)));
  const isGhost = transparentWalls;
  const ghostOpacity = Math.max(0.05, wallOpacity / 100);
  const isEvening = lightingMood === 'evening';
  const isNeoclassical = specs.style === 'neoclassical';
  const isModern = specs.style === 'modern' || specs.style === 'minimalist';

  const gateWidth = Math.min(3.6, Math.max(2.5, landW * 0.34));
  const gateHeight = 2.15;
  const fenceH = 1.65;

  const roadZ = yardFrontZ + 3.8;

  return (
    <group>
      {/* ==================== NEIGHBORHOOD CONTEXT & STREET ==================== */}
      {/* Surrounding earth/grass ground */}
      <mesh position={[cx, -0.06, cy]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial
          map={grassPbr.map}
          normalMap={grassPbr.normalMap}
          color="#b6c6a8"
          roughness={0.96}
        />
      </mesh>

      {/* Raised concrete sidewalk in front of gate */}
      <mesh position={[cx, -0.02, yardFrontZ + 1.1]} receiveShadow>
        <boxGeometry args={[80, 0.08, 2.1]} />
        <meshStandardMaterial
          map={paverPbr.map}
          normalMap={paverPbr.normalMap}
          color="#d5d2cb"
          roughness={0.82}
        />
      </mesh>
      {/* Sidewalk curb */}
      <mesh position={[cx, -0.02, yardFrontZ + 2.15]} receiveShadow>
        <boxGeometry args={[80, 0.12, 0.18]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.78} />
      </mesh>

      {/* Real Asphalt Street with dashed center line */}
      <mesh position={[cx, -0.05, roadZ]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 6.2]} />
        <meshStandardMaterial
          map={asphaltPbr.map}
          normalMap={asphaltPbr.normalMap}
          roughness={0.88}
        />
      </mesh>
      {Array.from({ length: 13 }).map((_, i) => (
        <mesh key={i} position={[cx - 30 + i * 5, -0.04, roadZ]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.2, 0.14]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
        </mesh>
      ))}

      {/* Subtle neighboring houses on left & right (low-contrast architectural context) */}
      {[-1, 1].map((side) => (
        <group key={side} position={[cx + side * (landW / 2 + 6.5), 0, yardCenterZ - 1.5]}>
          <mesh position={[0, 3.1, 0]} receiveShadow>
            <boxGeometry args={[7.2, 6.2, 9.5]} />
            <meshStandardMaterial
              map={plasterPbr.map}
              normalMap={plasterPbr.normalMap}
              color="#e6e2db"
              roughness={0.9}
            />
          </mesh>
          {/* Mid-floor cornice band */}
          <mesh position={[0, 3.1, 0]}>
            <boxGeometry args={[7.4, 0.16, 9.7]} />
            <meshStandardMaterial color="#cbc5bc" roughness={0.85} />
          </mesh>
          {/* Subtle recessed front windows */}
          {[-1.7, 1.7].map((wx) =>
            [1.6, 4.6].map((wy) => (
              <mesh key={`${wx}-${wy}`} position={[wx, wy, 4.78]}>
                <boxGeometry args={[1.4, 1.35, 0.08]} />
                <meshPhysicalMaterial
                  color="#94a9be"
                  roughness={0.12}
                  metalness={0.15}
                  reflectivity={0.8}
                />
              </mesh>
            )),
          )}
          <mesh position={[0, 6.35, 0]}>
            <boxGeometry args={[7.6, 0.3, 9.9]} />
            <meshStandardMaterial color="#5c6675" roughness={0.8} />
          </mesh>
          {/* Context trees */}
          <RealisticTree position={[side * 2.5, 0, 6.2]} scale={0.95} />
        </group>
      ))}

      {/* ==================== PROPERTY PLOT, LAWN & STONE YARD ==================== */}
      {/* Lush real grass plot */}
      <mesh position={[cx, -0.015, yardCenterZ]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[landW, actualLandD]} />
        <meshStandardMaterial
          map={grassPbr.map}
          normalMap={grassPbr.normalMap}
          normalScale={new THREE.Vector2(0.7, 0.7)}
          roughness={0.95}
        />
      </mesh>

      {/* Stone-paved front courtyard & car driveway */}
      <mesh
        position={[cx, 0.002, (bounds.maxY + yardFrontZ) / 2]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[Math.max(gateWidth + 1.8, bw * 0.86), Math.max(2.4, yardFrontZ - bounds.maxY)]} />
        <meshStandardMaterial
          map={paverPbr.map}
          normalMap={paverPbr.normalMap}
          normalScale={new THREE.Vector2(0.75, 0.75)}
          roughnessMap={paverPbr.roughnessMap}
          roughness={0.76}
        />
      </mesh>

      {/* Stone-clad foundation plinth */}
      <mesh position={[cx, 0.14, cy]} castShadow receiveShadow>
        <boxGeometry args={[bw + 0.55, 0.28, bd + 0.55]} />
        <meshStandardMaterial
          map={stonePbr.map}
          normalMap={stonePbr.normalMap}
          normalScale={new THREE.Vector2(0.85, 0.85)}
          color="#c8c2b8"
          roughness={0.82}
        />
      </mesh>

      {/* Granite entrance steps + porch canopy */}
      <group position={[cx, 0, bounds.maxY + 0.65]}>
        <mesh position={[0, 0.07, 0.2]} castShadow receiveShadow>
          <boxGeometry args={[2.5, 0.14, 0.95]} />
          <meshStandardMaterial color="#d4d0c8" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.18, -0.15]} castShadow receiveShadow>
          <boxGeometry args={[2.3, 0.12, 0.55]} />
          <meshStandardMaterial color="#e2dfd8" roughness={0.5} />
        </mesh>
        {/* Warm porch ceiling downlight in evening mode */}
        {isEvening && (
          <pointLight
            position={[0, 2.55, 0.25]}
            color="#ffcb7d"
            intensity={4.2}
            distance={9}
            decay={2}
          />
        )}
      </group>

      {/* ==================== REALISTIC TREES & FLOWERBEDS ==================== */}
      <RealisticTree position={[cx - landW / 2 + 1.25, 0, yardFrontZ - 1.3]} scale={0.95} />
      <RealisticTree position={[cx + landW / 2 - 1.25, 0, yardFrontZ - 1.5]} scale={0.82} />
      <RealisticTree position={[cx - landW / 2 + 1.1, 0, yardBackZ + 1.1]} scale={1.08} />

      {/* Flowerbed planters along front fence */}
      {[-1, 1].map((side) => (
        <group key={side} position={[cx + side * (landW / 2 - 1.65), 0.18, yardFrontZ - 0.55]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.9, 0.36, 0.55]} />
            <meshStandardMaterial map={stonePbr.map} normalMap={stonePbr.normalMap} roughness={0.85} />
          </mesh>
          {[-0.55, 0, 0.55].map((bx, bi) => (
            <mesh key={bi} position={[bx, 0.32, 0]} castShadow>
              <dodecahedronGeometry args={[0.28, 1]} />
              <meshStandardMaterial color={bi === 1 ? '#3b7335' : '#4a8540'} roughness={0.88} flatShading />
            </mesh>
          ))}
        </group>
      ))}

      {/* ==================== v4 EXTENDED EXTERIOR: SWIMMING POOL ==================== */}
      {specs.hasPool && (
        <group position={[cx + bw / 2 + 2.1, 0.04, cy + 0.5]}>
          {/* Stone pool coping deck */}
          <mesh position={[0, 0.02, 0]} receiveShadow>
            <boxGeometry args={[3.4, 0.08, 6.2]} />
            <meshStandardMaterial color="#e5e0d6" roughness={0.62} />
          </mesh>
          {/* Shimmering caustic turquoise water */}
          <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.75, 5.55]} />
            <meshPhysicalMaterial
              map={poolWaterTex}
              color="#38bdf8"
              roughness={0.08}
              metalness={0.12}
              clearcoat={1}
              envMapIntensity={1.9}
              emissive={isEvening ? '#0284c7' : '#000000'}
              emissiveIntensity={isEvening ? 0.45 : 0}
            />
          </mesh>
          {/* Chrome pool ladder */}
          {[-0.22, 0.22].map((lx, i) => (
            <mesh key={i} position={[lx, 0.38, 2.7]} castShadow>
              <cylinderGeometry args={[0.022, 0.022, 0.7, 10]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.15} />
            </mesh>
          ))}
        </group>
      )}

      {/* ==================== v4 EXTENDED EXTERIOR: GARAGE / CARPORT ==================== */}
      {specs.hasGarage && (
        <group position={[cx - bw / 2 - 2.2, 0, bounds.maxY - 1.2]}>
          <mesh position={[0, 0.02, 0]} receiveShadow>
            <boxGeometry args={[3.6, 0.05, 5.8]} />
            <meshStandardMaterial map={paverPbr.map} normalMap={paverPbr.normalMap} roughness={0.78} />
          </mesh>
          {[
            [-1.65, 1.35, -2.7],
            [1.65, 1.35, -2.7],
            [-1.65, 1.35, 2.7],
            [1.65, 1.35, 2.7],
          ].map(([px, py, pz], i) => (
            <mesh key={i} position={[px, py, pz]} castShadow>
              <boxGeometry args={[0.14, 2.7, 0.14]} />
              <meshStandardMaterial color="#272f3b" metalness={0.68} roughness={0.34} />
            </mesh>
          ))}
          <mesh position={[0, 2.74, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.75, 0.12, 6.0]} />
            <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.38} />
          </mesh>
          <mesh position={[0, 2.81, 0]}>
            <boxGeometry args={[3.45, 0.03, 5.7]} />
            <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.42} roughness={0.06} clearcoat={1} />
          </mesh>
        </group>
      )}

      {/* ==================== v4 EXTENDED EXTERIOR: PATIO CANOPY ==================== */}
      {specs.hasPatioCanopy && (
        <group position={[cx, 2.72, bounds.maxY + 1.35]}>
          <mesh castShadow>
            <boxGeometry args={[bw * 0.72, 0.09, 2.3]} />
            <meshStandardMaterial color="#1f2937" metalness={0.68} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[bw * 0.68, 0.03, 2.1]} />
            <meshPhysicalMaterial color="#cbe6f7" transparent opacity={0.44} roughness={0.05} clearcoat={1} />
          </mesh>
          {[-bw * 0.34, bw * 0.34].map((px, i) => (
            <mesh key={i} position={[px, -1.36, 1.05]} castShadow>
              <boxGeometry args={[0.12, 2.72, 0.12]} />
              <meshStandardMaterial color="#1f2937" metalness={0.68} roughness={0.32} />
            </mesh>
          ))}
        </group>
      )}

      {/* ==================== UPPER FLOORS (2..5) WITH REAL RECESS WINDOWS ==================== */}
      {!wallCutaway &&
        floors > 1 &&
        Array.from({ length: floors - 1 }).map((_, idx) => {
          const floorIndex = idx + 1;
          const yBase = floorIndex * floorH;
          const windowCols = Math.max(2, Math.min(4, Math.floor(bw / 2.8)));

          return (
            <group key={floorIndex} position={[cx, yBase, cy]}>
              {/* Architectural slab cornice */}
              <mesh position={[0, 0.08, 0]} castShadow={!isGhost} receiveShadow>
                <boxGeometry args={[bw + 0.42, 0.2, bd + 0.42]} />
                <meshStandardMaterial
                  key={isGhost ? 'ghost' : 'solid'}
                  color={isNeoclassical ? '#f4efe4' : '#e2dfd8'}
                  roughness={0.7}
                  transparent={isGhost}
                  opacity={isGhost ? ghostOpacity : 1}
                  depthWrite={!isGhost}
                />
              </mesh>

              {/* Upper floor plaster wall with real Poly Haven PBR */}
              <mesh position={[0, floorH / 2 + 0.05, 0]} castShadow={!isGhost} receiveShadow>
                <boxGeometry args={[bw - 0.02, floorH - 0.1, bd - 0.02]} />
                <meshStandardMaterial
                  key={isGhost ? 'ghost' : 'solid'}
                  map={isGhost ? null : plasterPbr.map}
                  normalMap={isGhost ? null : plasterPbr.normalMap}
                  normalScale={new THREE.Vector2(0.5, 0.5)}
                  roughnessMap={isGhost ? null : plasterPbr.roughnessMap}
                  color={specs.exteriorWallColor}
                  roughness={0.85}
                  transparent={isGhost}
                  opacity={isGhost ? ghostOpacity : 1}
                  depthWrite={!isGhost}
                />
                {isGhost && <Edges threshold={15} color="#64748b" />}
              </mesh>

              {/* Stone-clad architectural corner accent band */}
              {!isGhost && (
                <mesh position={[-bw / 2 + 0.55, floorH / 2 + 0.05, bd / 2 + 0.02]} castShadow>
                  <boxGeometry args={[0.95, floorH - 0.12, 0.08]} />
                  <meshStandardMaterial
                    map={stonePbr.map}
                    normalMap={stonePbr.normalMap}
                    normalScale={new THREE.Vector2(0.85, 0.85)}
                    roughness={0.82}
                  />
                </mesh>
              )}

              {/* Deep recessed architectural facade windows with mullions, curtains & evening glow */}
              {!isGhost &&
                Array.from({ length: windowCols }).map((__, wi) => {
                  const wx =
                    windowCols === 1
                      ? 0
                      : -bw * 0.28 + (wi * (bw * 0.56)) / (windowCols - 1);
                  const winW = Math.min(1.75, (bw * 0.48) / windowCols);
                  const winH = 1.68;
                  return (
                    <group key={wi} position={[wx, floorH * 0.54, bd / 2 + 0.03]}>
                      {/* Protruding architectural concrete surround frame */}
                      <mesh castShadow>
                        <boxGeometry args={[winW + 0.24, winH + 0.2, 0.16]} />
                        <meshStandardMaterial color="#e8e4dc" roughness={0.72} />
                      </mesh>
                      {/* Dark interior room depth backing (glows warm in evening!) */}
                      <mesh position={[0, 0, 0.05]}>
                        <boxGeometry args={[winW - 0.04, winH - 0.04, 0.04]} />
                        <meshStandardMaterial
                          color={isEvening ? '#f6cf8a' : '#263445'}
                          emissive={isEvening ? '#f5a623' : '#000000'}
                          emissiveIntensity={isEvening ? 0.95 : 0}
                          roughness={0.9}
                        />
                      </mesh>
                      {/* Soft interior pleated curtains visible through glass */}
                      {[-winW * 0.34, winW * 0.34].map((cxCurt, ci) => (
                        <mesh key={ci} position={[cxCurt, 0, 0.075]}>
                          <boxGeometry args={[winW * 0.24, winH - 0.08, 0.02]} />
                          <meshStandardMaterial
                            map={curtainPbr.map}
                            color={isEvening ? '#fff1d6' : '#e8e2d8'}
                            roughness={0.9}
                          />
                        </mesh>
                      ))}
                      {/* Reflective Xingfa glass pane */}
                      <mesh position={[0, 0, 0.095]}>
                        <boxGeometry args={[winW, winH, 0.015]} />
                        <meshPhysicalMaterial
                          color="#a8cde0"
                          transparent
                          opacity={isEvening ? 0.36 : 0.52}
                          roughness={0.04}
                          metalness={0.25}
                          clearcoat={1}
                          envMapIntensity={2.2}
                        />
                      </mesh>
                      {/* Dark Xingfa aluminum outer frame + center mullion + transom */}
                      <mesh position={[0, 0, 0.108]}>
                        <boxGeometry args={[0.04, winH, 0.03]} />
                        <meshStandardMaterial color="#1f2937" metalness={0.72} roughness={0.28} />
                      </mesh>
                      <mesh position={[0, winH * 0.2, 0.108]}>
                        <boxGeometry args={[winW, 0.032, 0.03]} />
                        <meshStandardMaterial color="#1f2937" metalness={0.72} roughness={0.28} />
                      </mesh>
                      {/* Protruding stone windowsill */}
                      <mesh position={[0, -winH / 2 - 0.07, 0.12]} castShadow>
                        <boxGeometry args={[winW + 0.3, 0.07, 0.24]} />
                        <meshStandardMaterial color="#d4cfc6" roughness={0.55} />
                      </mesh>
                    </group>
                  );
                })}

              {/* Front Balcony with tempered glass balustrade & stainless posts */}
              {!isGhost && (
                <group position={[0, 0.12, bd / 2 + 0.62]}>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[bw * 0.78, 0.16, 1.24]} />
                    <meshStandardMaterial color="#d8d4cc" roughness={0.68} />
                  </mesh>
                  <mesh position={[0, 0.54, 0.58]}>
                    <boxGeometry args={[bw * 0.76, 0.94, 0.025]} />
                    <meshPhysicalMaterial
                      color="#cfe7f5"
                      transparent
                      opacity={0.34}
                      roughness={0.04}
                      metalness={0.22}
                      clearcoat={1}
                      envMapIntensity={2.0}
                    />
                  </mesh>
                  <mesh position={[0, 1.02, 0.58]}>
                    <boxGeometry args={[bw * 0.78, 0.045, 0.065]} />
                    <meshStandardMaterial
                      color={isNeoclassical ? '#b89758' : '#1f2937'}
                      metalness={0.78}
                      roughness={0.24}
                    />
                  </mesh>
                  {/* Stainless railing stanchions */}
                  {[-0.38, -0.13, 0.13, 0.38].map((f, si) => (
                    <mesh key={si} position={[bw * f, 0.54, 0.58]}>
                      <cylinderGeometry args={[0.02, 0.02, 0.96, 8]} />
                      <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
                    </mesh>
                  ))}
                  {/* Warm facade wall sconce light in evening */}
                  {isEvening && (
                    <pointLight
                      position={[0, 1.8, -0.25]}
                      color="#ffd08a"
                      intensity={3.5}
                      distance={8}
                      decay={2}
                    />
                  )}
                </group>
              )}

              {/* Modern vertical teak wood-slat sun louvers */}
              {!isGhost && isModern && (
                <group position={[bw / 2 - 0.55, floorH * 0.52, bd / 2 + 0.14]}>
                  {[0, 1, 2, 3, 4, 5].map((li) => (
                    <mesh key={li} position={[li * 0.11 - 0.25, 0, 0]} castShadow>
                      <boxGeometry args={[0.055, floorH - 0.22, 0.16]} />
                      <meshStandardMaterial
                        map={woodLouverPbr.map}
                        normalMap={woodLouverPbr.normalMap}
                        color="#a46e42"
                        roughness={0.54}
                      />
                    </mesh>
                  ))}
                </group>
              )}

              {/* Neoclassical pilasters */}
              {!isGhost &&
                isNeoclassical &&
                [-bw / 2 + 0.22, bw / 2 - 0.22].map((px, pi) => (
                  <mesh key={pi} position={[px, floorH / 2, bd / 2 + 0.09]} castShadow>
                    <boxGeometry args={[0.38, floorH, 0.18]} />
                    <meshStandardMaterial color="#f6f1e6" roughness={0.65} />
                  </mesh>
                ))}
            </group>
          );
        })}

      {/* ==================== ARCHITECTURAL ROOF ==================== */}
      {showRoof && !wallCutaway && (
        <ArchitecturalRoof
          specs={specs}
          cx={cx}
          cy={cy}
          bw={bw}
          bd={bd}
          roofBaseY={floors * floorH}
          isGhost={isGhost}
          ghostOpacity={ghostOpacity}
        />
      )}

      {/* ==================== PILLARED PERIMETER FENCE & GATE ==================== */}
      {specs.hasFence && (
        <group>
          {/* Back fence wall with pillars */}
          <mesh position={[cx, fenceH / 2, yardBackZ]} castShadow receiveShadow>
            <boxGeometry args={[landW, fenceH, 0.2]} />
            <meshStandardMaterial
              map={plasterPbr.map}
              normalMap={plasterPbr.normalMap}
              color={specs.fenceColor}
              roughness={0.85}
            />
          </mesh>
          {/* Left & Right side fences with spaced pillars */}
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh position={[cx + side * (landW / 2), fenceH / 2, yardCenterZ]} castShadow receiveShadow>
                <boxGeometry args={[0.2, fenceH, actualLandD]} />
                <meshStandardMaterial
                  map={plasterPbr.map}
                  normalMap={plasterPbr.normalMap}
                  color={specs.fenceColor}
                  roughness={0.85}
                />
              </mesh>
              {/* Side pillars with stone caps */}
              {[0, 0.33, 0.66, 1].map((t, pi) => (
                <group
                  key={pi}
                  position={[cx + side * (landW / 2), 0, yardBackZ + t * actualLandD]}
                >
                  <mesh position={[0, (fenceH + 0.24) / 2, 0]} castShadow receiveShadow>
                    <boxGeometry args={[0.38, fenceH + 0.24, 0.38]} />
                    <meshStandardMaterial
                      map={plasterPbr.map}
                      color={specs.fenceColor}
                      roughness={0.82}
                    />
                  </mesh>
                  <mesh position={[0, fenceH + 0.28, 0]} castShadow>
                    <boxGeometry args={[0.48, 0.09, 0.48]} />
                    <meshStandardMaterial color="#475569" roughness={0.5} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}

          {/* Front fence bays (concrete base wall + wrought iron vertical bars) */}
          {[-1, 1].map((side) => {
            const sideLen = Math.max(0.6, (landW - gateWidth) / 2 - 0.32);
            const sx = cx + side * (gateWidth / 2 + sideLen / 2 + 0.22);
            const railCount = Math.max(3, Math.floor(sideLen / 0.22));
            return (
              <group key={side} position={[sx, 0, yardFrontZ]}>
                {/* Concrete lower wall with stone base */}
                <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
                  <boxGeometry args={[sideLen, 0.96, 0.22]} />
                  <meshStandardMaterial
                    map={plasterPbr.map}
                    normalMap={plasterPbr.normalMap}
                    color={specs.fenceColor}
                    roughness={0.84}
                  />
                </mesh>
                {/* Coping cap on lower wall */}
                <mesh position={[0, 0.98, 0]}>
                  <boxGeometry args={[sideLen + 0.04, 0.06, 0.28]} />
                  <meshStandardMaterial color="#cbd5e1" roughness={0.55} />
                </mesh>
                {/* Upper iron fence bars */}
                <mesh position={[0, fenceH - 0.04, 0]} castShadow>
                  <boxGeometry args={[sideLen, 0.05, 0.05]} />
                  <meshStandardMaterial color={specs.gateColor} metalness={0.72} roughness={0.3} />
                </mesh>
                {Array.from({ length: railCount }).map((_, ri) => {
                  const rx = -sideLen / 2 + 0.1 + (ri * (sideLen - 0.2)) / Math.max(1, railCount - 1);
                  return (
                    <mesh key={ri} position={[rx, 1.32, 0]} castShadow>
                      <boxGeometry args={[0.025, 0.68, 0.025]} />
                      <meshStandardMaterial color={specs.gateColor} metalness={0.72} roughness={0.3} />
                    </mesh>
                  );
                })}
              </group>
            );
          })}

          {/* Grand Gate Pillars with stone plinths, molded caps & glowing lanterns */}
          {[-1, 1].map((side) => (
            <group key={side} position={[cx + side * (gateWidth / 2 + 0.26), 0, yardFrontZ]}>
              {/* Stone-clad base */}
              <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.52, 0.8, 0.52]} />
                <meshStandardMaterial map={stonePbr.map} normalMap={stonePbr.normalMap} roughness={0.8} />
              </mesh>
              {/* Main concrete column */}
              <mesh position={[0, (gateHeight + 0.35) / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.46, gateHeight + 0.35, 0.46]} />
                <meshStandardMaterial map={plasterPbr.map} color={specs.fenceColor} roughness={0.8} />
              </mesh>
              {/* Molded granite cap */}
              <mesh position={[0, gateHeight + 0.4, 0]} castShadow>
                <boxGeometry args={[0.6, 0.11, 0.6]} />
                <meshStandardMaterial color="#334155" roughness={0.45} />
              </mesh>
              {/* Pillar lantern (with real glowing pointLight in evening!) */}
              <mesh position={[0, gateHeight + 0.59, 0]}>
                <boxGeometry args={[0.22, 0.26, 0.22]} />
                <meshStandardMaterial
                  color="#fef3c7"
                  emissive="#fbbf24"
                  emissiveIntensity={isEvening ? 2.4 : 0.35}
                />
              </mesh>
              <mesh position={[0, gateHeight + 0.76, 0]}>
                <coneGeometry args={[0.19, 0.12, 4]} />
                <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.3} />
              </mesh>
              {isEvening && (
                <pointLight
                  position={[0, gateHeight + 0.65, 0.35]}
                  color="#ffc978"
                  intensity={3.0}
                  distance={7.5}
                  decay={2}
                />
              )}
            </group>
          ))}

          {/* Detailed 8-style Gate */}
          <group position={[cx, 0, yardFrontZ]}>
            <GateModel
              gateType={specs.gateType}
              gateColor={specs.gateColor}
              width={gateWidth}
              height={gateHeight}
            />
          </group>
        </group>
      )}
    </group>
  );
};
