import React, { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { getCatalogItem } from '../../data/furnitureCatalog';
import type { FurnitureItem, LightingMood } from '../../types/floorplan';
import { RealisticTree } from './Exterior3D';
import { GltfModel } from './GltfModel';
import {
  getFabricPbrSet,
  getPaintingTexture,
  getPbrTextureSet,
  getPoolWaterTexture,
  getTvScreenTexture,
} from './textures';

interface Furniture3DProps {
  item: FurnitureItem;
  isSelected: boolean;
  lightingMood?: LightingMood;
  onSelect: (id: string) => void;
}

const FallbackPlaceholder: React.FC<{ w: number; h: number; d: number; color: string }> = ({
  w,
  h,
  d,
  color,
}) => (
  <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
    <boxGeometry args={[w * 0.9, h * 0.85, d * 0.9]} />
    <meshStandardMaterial color={color} roughness={0.7} />
  </mesh>
);

/** Realistic 1:1 scale car (Sedan, SUV, Pickup, 7-seat MPV) with clearcoat paint, cabin glass, wheels & LEDs */
const RealisticCar: React.FC<{
  type: string;
  w: number;
  h: number;
  d: number;
  paintColor: string;
  isEvening: boolean;
}> = ({ type, w, h, d, paintColor, isEvening }) => {
  const isPickup = type === 'car-pickup';
  const isSuv = type === 'car-suv' || type === 'car-mpv';
  const wheelR = isPickup ? 0.42 : isSuv ? 0.38 : 0.33;
  const bodyH = isPickup ? 0.68 : isSuv ? 0.64 : 0.52;
  const bodyY = wheelR + bodyH * 0.46;
  const cabinH = h - (bodyY + bodyH * 0.45);
  const cabinD = isPickup ? d * 0.42 : isSuv ? d * 0.62 : d * 0.52;
  const cabinZ = isPickup ? -d * 0.06 : isSuv ? -d * 0.05 : -d * 0.03;

  const wheelPositions: Array<[number, number, number]> = [
    [-w / 2 + 0.06, wheelR, d * 0.31],
    [w / 2 - 0.06, wheelR, d * 0.31],
    [-w / 2 + 0.06, wheelR, -d * 0.31],
    [w / 2 - 0.06, wheelR, -d * 0.31],
  ];

  return (
    <group>
      {/* Lower chassis + bumper */}
      <mesh position={[0, bodyY - bodyH * 0.32, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.96, bodyH * 0.36, d * 0.98]} />
        <meshStandardMaterial color="#181c24" roughness={0.65} metalness={0.25} />
      </mesh>
      {/* Main sculpted clearcoat car body */}
      <mesh position={[0, bodyY, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.98, bodyH, d * 0.96]} />
        <meshPhysicalMaterial
          color={paintColor}
          metalness={0.55}
          roughness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.08}
          envMapIntensity={1.8}
        />
      </mesh>
      {/* Pickup open truck bed liner */}
      {isPickup && (
        <mesh position={[0, bodyY + bodyH * 0.36, -d * 0.3]}>
          <boxGeometry args={[w * 0.84, 0.24, d * 0.32]} />
          <meshStandardMaterial color="#1f2937" roughness={0.85} />
        </mesh>
      )}
      {/* Upper cabin roof */}
      <mesh position={[0, bodyY + bodyH * 0.5 + cabinH * 0.44, cabinZ]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.84, cabinH * 0.9, cabinD]} />
        <meshPhysicalMaterial
          color={paintColor}
          metalness={0.55}
          roughness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.08}
          envMapIntensity={1.8}
        />
      </mesh>
      {/* Tinted windshield + rear + side windows */}
      <mesh position={[0, bodyY + bodyH * 0.5 + cabinH * 0.42, cabinZ]}>
        <boxGeometry args={[w * 0.86, cabinH * 0.72, cabinD * 0.92]} />
        <meshPhysicalMaterial
          color="#0f172a"
          roughness={0.05}
          metalness={0.35}
          clearcoat={1}
          envMapIntensity={2.2}
        />
      </mesh>
      <mesh
        position={[0, bodyY + bodyH * 0.5 + cabinH * 0.42, cabinZ + cabinD * 0.52]}
        rotation={[-0.45, 0, 0]}
      >
        <boxGeometry args={[w * 0.8, cabinH * 0.92, 0.04]} />
        <meshPhysicalMaterial color="#111827" roughness={0.05} metalness={0.3} clearcoat={1} />
      </mesh>
      {/* Side mirrors */}
      {[-w * 0.5, w * 0.5].map((mx, i) => (
        <mesh key={i} position={[mx, bodyY + bodyH * 0.58, cabinZ + cabinD * 0.35]} castShadow>
          <boxGeometry args={[0.14, 0.09, 0.12]} />
          <meshStandardMaterial color={paintColor} metalness={0.5} roughness={0.22} />
        </mesh>
      ))}
      {/* Front grille */}
      <mesh position={[0, bodyY - 0.04, d * 0.485]}>
        <boxGeometry args={[w * 0.52, bodyH * 0.46, 0.04]} />
        <meshStandardMaterial color="#111827" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* LED Headlights (glow in evening!) */}
      {[-w * 0.34, w * 0.34].map((hx, i) => (
        <mesh key={i} position={[hx, bodyY + 0.05, d * 0.485]}>
          <boxGeometry args={[w * 0.2, 0.12, 0.04]} />
          <meshStandardMaterial
            color="#f8fafc"
            emissive="#fef3c7"
            emissiveIntensity={isEvening ? 2.5 : 0.35}
          />
        </mesh>
      ))}
      {/* Red LED Taillights */}
      {[-w * 0.34, w * 0.34].map((tx, i) => (
        <mesh key={i} position={[tx, bodyY + 0.06, -d * 0.485]}>
          <boxGeometry args={[w * 0.22, 0.12, 0.04]} />
          <meshStandardMaterial
            color="#991b1b"
            emissive="#ef4444"
            emissiveIntensity={isEvening ? 1.8 : 0.2}
          />
        </mesh>
      ))}
      {/* 4 Alloy Wheels with rubber tires */}
      {wheelPositions.map(([wx, wy, wz], idx) => (
        <group key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]}>
          <mesh castShadow>
            <cylinderGeometry args={[wheelR, wheelR, 0.24, 20]} />
            <meshStandardMaterial color="#16181d" roughness={0.88} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[wheelR * 0.62, wheelR * 0.62, 0.255, 16]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const Furniture3D: React.FC<Furniture3DProps> = ({
  item,
  isSelected,
  lightingMood = 'day',
  onSelect,
}) => {
  const { width: w, depth: d, height: h, color, secondaryColor = '#e2e8f0' } = item;
  const rotRad = (-item.rotation * Math.PI) / 180;
  const catalog = getCatalogItem(item.type);
  const isEvening = lightingMood === 'evening';

  const fabricPbr = useMemo(() => getFabricPbrSet(2.5, 2.5), []);
  const woodPbr = useMemo(() => getPbrTextureSet('wood-walnut', 1.2, 1.2), []);
  const marblePbr = useMemo(() => getPbrTextureSet('tile-marble', 1.2, 1.2), []);
  const tvTex = useMemo(() => getTvScreenTexture(), []);
  const paintingTex = useMemo(() => getPaintingTexture(), []);
  const waterTex = useMemo(() => getPoolWaterTexture(), []);

  const renderModel = () => {
    // 1. REAL CC0 glTF 3D MODELS FROM POLY HAVEN
    if (catalog?.gltfPath) {
      // Special composite glTF items (TV Stand + 4K Smart TV, Dining Table + 4 Chairs, Stove + Range Hood, Hanging Lamps)
      if (item.type === 'tv-stand') {
        return (
          <group>
            <Suspense fallback={<FallbackPlaceholder w={w} h={0.52} d={d} color={color} />}>
              <GltfModel
                path={catalog.gltfPath}
                targetWidth={w}
                targetHeight={0.54}
                targetDepth={d}
              />
            </Suspense>
            {/* Ultra-slim 65" 4K Smart TV with realistic glowing landscape screen */}
            <mesh position={[0, 1.02, -d * 0.12]} castShadow>
              <boxGeometry args={[w * 0.72, 0.84, 0.04]} />
              <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.25} />
            </mesh>
            <mesh position={[0, 1.02, -d * 0.12 + 0.022]}>
              <planeGeometry args={[w * 0.69, 0.79]} />
              <meshStandardMaterial
                map={tvTex}
                emissive="#ffffff"
                emissiveMap={tvTex}
                emissiveIntensity={isEvening ? 0.65 : 0.18}
                roughness={0.12}
              />
            </mesh>
            <mesh position={[0, 0.58, -d * 0.12]}>
              <boxGeometry args={[0.26, 0.12, 0.14]} />
              <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.3} />
            </mesh>
          </group>
        );
      }

      if (item.type === 'dining-set') {
        return (
          <group>
            <Suspense fallback={<FallbackPlaceholder w={w} h={h} d={d} color={color} />}>
              <GltfModel
                path="/assets/models/dining_table/dining_table.gltf"
                targetWidth={w * 0.86}
                targetHeight={0.76}
                targetDepth={d * 0.66}
              />
              {[-w * 0.25, w * 0.25].map((cx, i) => (
                <React.Fragment key={i}>
                  <group position={[cx, 0, -d * 0.42]}>
                    <GltfModel
                      path="/assets/models/dining_chair_02/dining_chair_02.gltf"
                      targetWidth={0.48}
                      targetHeight={0.86}
                      targetDepth={0.48}
                    />
                  </group>
                  <group position={[cx, 0, d * 0.42]}>
                    <GltfModel
                      path="/assets/models/dining_chair_02/dining_chair_02.gltf"
                      targetWidth={0.48}
                      targetHeight={0.86}
                      targetDepth={0.48}
                      rotationY={Math.PI}
                    />
                  </group>
                </React.Fragment>
              ))}
            </Suspense>
          </group>
        );
      }

      if (item.type === 'kitchen-stove') {
        return (
          <group>
            <Suspense fallback={<FallbackPlaceholder w={w} h={0.9} d={d} color={color} />}>
              <GltfModel
                path={catalog.gltfPath}
                targetWidth={w * 0.92}
                targetHeight={0.9}
                targetDepth={d * 0.95}
              />
            </Suspense>
            {/* Stainless architectural range hood above stove */}
            <mesh position={[0, 1.72, -d * 0.05]} castShadow>
              <boxGeometry args={[w * 0.96, 0.14, d * 0.82]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh position={[0, 2.08, -d * 0.14]} castShadow>
              <boxGeometry args={[0.32, 0.62, 0.28]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.86} roughness={0.24} />
            </mesh>
          </group>
        );
      }

      if (item.type === 'chandelier' || item.type === 'pendant-lamp') {
        const hangY = 2.85 - h;
        return (
          <group position={[0, hangY, 0]}>
            <Suspense fallback={<FallbackPlaceholder w={w} h={h} d={d} color={color} />}>
              <GltfModel path={catalog.gltfPath} targetWidth={w} targetHeight={h} targetDepth={d} />
            </Suspense>
            {isEvening && (
              <pointLight
                position={[0, 0.1, 0]}
                color="#ffd599"
                intensity={4.2}
                distance={8.5}
                decay={2}
              />
            )}
          </group>
        );
      }

      return (
        <Suspense fallback={<FallbackPlaceholder w={w} h={h} d={d} color={color} />}>
          <GltfModel
            path={catalog.gltfPath}
            targetWidth={w}
            targetHeight={h}
            targetDepth={d}
            carPaintColor={item.type.startsWith('car-') ? color : undefined}
          />
        </Suspense>
      );
    }

    // 2. REAL-SCALE CARS (Sedan, SUV, Pickup, MPV)
    if (item.type.startsWith('car-')) {
      return (
        <RealisticCar
          type={item.type}
          w={w}
          h={h}
          d={d}
          paintColor={color}
          isEvening={isEvening}
        />
      );
    }

    // 3. SCULPTED PBR ARCHITECTURAL MODELS
    switch (item.type) {
      case 'bed-king':
      case 'bed-double':
      case 'bed-single': {
        const pillowCount = item.type === 'bed-single' ? 1 : 2;
        return (
          <group>
            {/* Solid wooden bed base frame + tapered legs */}
            <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.24, d]} />
              <meshStandardMaterial
                map={woodPbr.map}
                normalMap={woodPbr.normalMap}
                color={color}
                roughness={0.55}
              />
            </mesh>
            {/* Padded upholstered headboard */}
            <mesh position={[0, h * 0.56, -d / 2 + 0.08]} castShadow receiveShadow>
              <boxGeometry args={[w + 0.04, h * 0.88, 0.14]} />
              <meshStandardMaterial
                map={fabricPbr.map}
                normalMap={fabricPbr.normalMap}
                color={color}
                roughness={0.88}
              />
            </mesh>
            {/* Thick plush mattress */}
            <mesh position={[0, 0.42, 0.05]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.08, 0.24, d - 0.2]} />
              <meshStandardMaterial
                map={fabricPbr.map}
                color="#f8f6f2"
                roughness={0.9}
              />
            </mesh>
            {/* Folded textured duvet blanket draping over lower 65% */}
            <mesh position={[0, 0.46, d * 0.16]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.04, 0.22, d * 0.62]} />
              <meshStandardMaterial
                map={fabricPbr.map}
                normalMap={fabricPbr.normalMap}
                color={secondaryColor}
                roughness={0.92}
              />
            </mesh>
            {/* Plump angled pillows */}
            {Array.from({ length: pillowCount }).map((_, i) => {
              const px =
                pillowCount === 1 ? 0 : (i === 0 ? -w * 0.23 : w * 0.23);
              return (
                <mesh
                  key={i}
                  position={[px, 0.62, -d * 0.27]}
                  rotation={[0.28, 0, 0]}
                  scale={[1, 0.45, 0.72]}
                  castShadow
                >
                  <sphereGeometry args={[w * 0.22, 16, 12]} />
                  <meshStandardMaterial
                    map={fabricPbr.map}
                    color="#ffffff"
                    roughness={0.9}
                  />
                </mesh>
              );
            })}
          </group>
        );
      }

      case 'wardrobe':
        return (
          <group>
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial
                map={woodPbr.map}
                normalMap={woodPbr.normalMap}
                color={color}
                roughness={0.5}
              />
            </mesh>
            {/* Tinted glass wardrobe doors with aluminum frames & vertical pulls */}
            {[-w * 0.25, w * 0.25].map((dx, i) => (
              <group key={i} position={[dx, h / 2, d / 2 + 0.01]}>
                <mesh>
                  <boxGeometry args={[w * 0.46, h - 0.08, 0.025]} />
                  <meshPhysicalMaterial
                    color={secondaryColor}
                    roughness={0.12}
                    metalness={0.25}
                    clearcoat={0.9}
                  />
                </mesh>
                <mesh position={[i === 0 ? w * 0.18 : -w * 0.18, 0, 0.025]}>
                  <boxGeometry args={[0.02, 0.55, 0.03]} />
                  <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
                </mesh>
              </group>
            ))}
          </group>
        );

      case 'kitchen-counter':
        return (
          <group>
            {/* Lower cabinetry */}
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.84, d]} />
              <meshStandardMaterial color={color} roughness={0.45} />
            </mesh>
            {/* Real Marble countertop */}
            <mesh position={[0, 0.86, 0.01]} castShadow receiveShadow>
              <boxGeometry args={[w + 0.04, 0.05, d + 0.04]} />
              <meshStandardMaterial
                map={marblePbr.map}
                normalMap={marblePbr.normalMap}
                roughness={0.18}
                metalness={0.08}
              />
            </mesh>
            {/* Stainless undermount sink + gooseneck chrome faucet */}
            <mesh position={[w * 0.22, 0.888, 0]}>
              <boxGeometry args={[0.72, 0.02, 0.44]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[w * 0.22, 1.06, -d * 0.3]}>
              <cylinderGeometry args={[0.015, 0.015, 0.34, 10]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.15} />
            </mesh>
            <mesh position={[w * 0.22, 1.22, -d * 0.18]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 0.24, 10]} />
              <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.15} />
            </mesh>
            {/* Upper wall-mounted cabinets */}
            <mesh position={[0, 1.92, -d * 0.18]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.78, d * 0.58]} />
              <meshStandardMaterial
                map={woodPbr.map}
                color={secondaryColor}
                roughness={0.5}
              />
            </mesh>
          </group>
        );

      case 'kitchen-island':
        return (
          <group>
            <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
              <boxGeometry args={[w * 0.92, 0.88, d * 0.72]} />
              <meshStandardMaterial map={woodPbr.map} color={secondaryColor} roughness={0.52} />
            </mesh>
            <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.06, d]} />
              <meshStandardMaterial
                map={marblePbr.map}
                normalMap={marblePbr.normalMap}
                color={color}
                roughness={0.18}
              />
            </mesh>
            {/* 2 bar stools */}
            {[-w * 0.26, w * 0.26].map((sx, i) => (
              <group key={i} position={[sx, 0, d * 0.44]}>
                <mesh position={[0, 0.32, 0]} castShadow>
                  <cylinderGeometry args={[0.025, 0.03, 0.64, 10]} />
                  <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0.66, 0]} castShadow>
                  <cylinderGeometry args={[0.19, 0.17, 0.06, 16]} />
                  <meshStandardMaterial color="#9c6644" roughness={0.6} />
                </mesh>
              </group>
            ))}
          </group>
        );

      case 'fridge': {
        const doorW = (w - 0.04) / 2;
        const upperH = h * 0.62;
        const lowerH = h * 0.31;
        return (
          <group>
            {/* Main insulated cabinet body */}
            <mesh position={[0, h / 2 + 0.02, -0.025]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.01, h - 0.04, d - 0.05]} />
              <meshStandardMaterial color="#272d36" metalness={0.55} roughness={0.42} />
            </mesh>
            {/* Twin French upper doors with brushed metal sheen */}
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * (doorW / 2 + 0.008), h - upperH / 2 - 0.02, d / 2 - 0.02]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[doorW, upperH, 0.045]} />
                <meshStandardMaterial color={color} metalness={0.78} roughness={0.22} />
              </mesh>
            ))}
            {/* Bottom pull-out freezer drawer */}
            <mesh position={[0, lowerH / 2 + 0.04, d / 2 - 0.02]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.02, lowerH, 0.045]} />
              <meshStandardMaterial color={color} metalness={0.78} roughness={0.22} />
            </mesh>
            {/* Ice & Water dispenser alcove on left door + digital LED readout */}
            <mesh position={[-w * 0.25, h * 0.65, d / 2 + 0.004]}>
              <boxGeometry args={[0.21, 0.34, 0.016]} />
              <meshStandardMaterial color="#111827" roughness={0.25} metalness={0.55} />
            </mesh>
            <mesh position={[-w * 0.25, h * 0.77, d / 2 + 0.014]}>
              <boxGeometry args={[0.15, 0.04, 0.006]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.8} />
            </mesh>
            <mesh position={[-w * 0.25, h * 0.51, d / 2 + 0.016]}>
              <boxGeometry args={[0.17, 0.018, 0.032]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
            </mesh>
            {/* Vertical tubular brushed-chrome handles with standoffs */}
            {[-0.055, 0.055].map((hx, i) => (
              <group key={i} position={[hx, h * 0.67, d / 2 + 0.028]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.011, 0.011, 0.64, 12]} />
                  <meshStandardMaterial color={secondaryColor} metalness={0.94} roughness={0.14} />
                </mesh>
                {[-0.26, 0.26].map((sy, si) => (
                  <mesh key={si} position={[0, sy, -0.016]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.008, 0.008, 0.03, 8]} />
                    <meshStandardMaterial color={secondaryColor} metalness={0.94} roughness={0.14} />
                  </mesh>
                ))}
              </group>
            ))}
            {/* Horizontal freezer drawer handle */}
            <mesh position={[0, lowerH + 0.0, d / 2 + 0.028]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.011, 0.011, w * 0.68, 12]} />
              <meshStandardMaterial color={secondaryColor} metalness={0.94} roughness={0.14} />
            </mesh>
            {/* Top hinge covers & bottom plinth */}
            {[-w * 0.42, w * 0.42].map((hx, i) => (
              <mesh key={i} position={[hx, h - 0.005, d / 2 - 0.04]}>
                <boxGeometry args={[0.06, 0.025, 0.08]} />
                <meshStandardMaterial color="#1f2937" roughness={0.4} />
              </mesh>
            ))}
            <mesh position={[0, 0.02, 0]}>
              <boxGeometry args={[w - 0.04, 0.04, d - 0.06]} />
              <meshStandardMaterial color="#111827" roughness={0.7} />
            </mesh>
          </group>
        );
      }

      case 'bathtub':
        return (
          <group>
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshPhysicalMaterial color={color} roughness={0.12} clearcoat={1} />
            </mesh>
            <mesh position={[0, h - 0.05, 0]}>
              <boxGeometry args={[w - 0.16, 0.12, d - 0.16]} />
              <meshStandardMaterial color="#bae6fd" roughness={0.08} metalness={0.1} />
            </mesh>
            {/* Freestanding chrome filler */}
            <mesh position={[w * 0.44, h + 0.18, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.028, 0.55, 10]} />
              <meshStandardMaterial color={secondaryColor} metalness={0.94} roughness={0.15} />
            </mesh>
          </group>
        );

      case 'shower':
        return (
          <group>
            <mesh position={[0, 0.04, 0]} receiveShadow>
              <boxGeometry args={[w, 0.08, d]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
            </mesh>
            {/* Glass enclosure panels */}
            <mesh position={[0, h / 2, d / 2 - 0.02]}>
              <boxGeometry args={[w, h, 0.025]} />
              <meshPhysicalMaterial color={color} transparent opacity={0.32} roughness={0.05} clearcoat={1} />
            </mesh>
            <mesh position={[w / 2 - 0.02, h / 2, 0]}>
              <boxGeometry args={[0.025, h, d]} />
              <meshPhysicalMaterial color={color} transparent opacity={0.32} roughness={0.05} clearcoat={1} />
            </mesh>
            {/* Rain shower column (sen cây) */}
            <mesh position={[0, h * 0.58, -d / 2 + 0.08]}>
              <cylinderGeometry args={[0.018, 0.018, h * 0.72, 10]} />
              <meshStandardMaterial color={secondaryColor} metalness={0.92} roughness={0.18} />
            </mesh>
            <mesh position={[0, h * 0.92, -d * 0.18]}>
              <cylinderGeometry args={[0.14, 0.14, 0.025, 16]} />
              <meshStandardMaterial color={secondaryColor} metalness={0.92} roughness={0.18} />
            </mesh>
          </group>
        );

      case 'sink-vanity':
        return (
          <group>
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.78, d]} />
              <meshStandardMaterial map={woodPbr.map} color={color} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.85, 0]} castShadow>
              <boxGeometry args={[w + 0.04, 0.06, d + 0.04]} />
              <meshStandardMaterial map={marblePbr.map} color="#ffffff" roughness={0.18} />
            </mesh>
            <mesh position={[0, 0.94, 0.02]} castShadow>
              <cylinderGeometry args={[0.22, 0.18, 0.14, 20]} />
              <meshPhysicalMaterial color={secondaryColor} roughness={0.1} clearcoat={1} />
            </mesh>
            {/* LED Backlit Mirror */}
            <mesh position={[0, 1.48, -d * 0.42]}>
              <boxGeometry args={[w * 0.86, 0.74, 0.035]} />
              <meshPhysicalMaterial color="#e0f2fe" metalness={0.9} roughness={0.06} clearcoat={1} />
            </mesh>
          </group>
        );

      case 'toilet':
        return (
          <group>
            <mesh position={[0, 0.22, 0.06]} castShadow receiveShadow>
              <cylinderGeometry args={[w * 0.46, w * 0.34, 0.42, 18]} />
              <meshPhysicalMaterial color={color} roughness={0.12} clearcoat={1} />
            </mesh>
            <mesh position={[0, 0.56, -d * 0.28]} castShadow>
              <boxGeometry args={[w * 0.88, 0.42, 0.2]} />
              <meshPhysicalMaterial color={color} roughness={0.12} clearcoat={1} />
            </mesh>
          </group>
        );

      case 'ac-wall':
        return (
          <group position={[0, 2.35, 0]}>
            <mesh castShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={color} roughness={0.28} metalness={0.12} />
            </mesh>
            <mesh position={[0, -h * 0.3, d / 2 + 0.005]}>
              <boxGeometry args={[w * 0.86, 0.045, 0.015]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.4} />
            </mesh>
          </group>
        );

      case 'ac-standing':
        return (
          <group>
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={color} roughness={0.28} metalness={0.18} />
            </mesh>
            <mesh position={[0, h * 0.76, d / 2 + 0.008]}>
              <boxGeometry args={[w * 0.78, h * 0.28, 0.018]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.3} />
            </mesh>
          </group>
        );

      case 'ceiling-fan':
        return (
          <group position={[0, 2.52, 0]}>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.32, 10]} />
              <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.14, 0.14, 0.09, 16]} />
              <meshStandardMaterial
                color={secondaryColor}
                emissive={isEvening ? '#fde68a' : '#000000'}
                emissiveIntensity={isEvening ? 1.8 : 0}
              />
            </mesh>
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh
                key={i}
                position={[
                  Math.cos((i * Math.PI * 2) / 5) * 0.36,
                  0.04,
                  Math.sin((i * Math.PI * 2) / 5) * 0.36,
                ]}
                rotation={[0, -(i * Math.PI * 2) / 5, 0.08]}
                castShadow
              >
                <boxGeometry args={[0.56, 0.018, 0.12]} />
                <meshStandardMaterial color={color} roughness={0.5} />
              </mesh>
            ))}
          </group>
        );

      case 'standing-fan':
        return (
          <group>
            <mesh position={[0, 0.03, 0]} castShadow>
              <cylinderGeometry args={[0.2, 0.22, 0.05, 18]} />
              <meshStandardMaterial color={color} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.56, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.028, 1.05, 10]} />
              <meshStandardMaterial color={secondaryColor} metalness={0.7} roughness={0.25} />
            </mesh>
            <mesh position={[0, 1.08, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[0.21, 0.018, 10, 24]} />
              <meshStandardMaterial color={secondaryColor} metalness={0.75} roughness={0.25} />
            </mesh>
          </group>
        );

      case 'washing-machine':
        return (
          <group>
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={color} roughness={0.3} metalness={0.22} />
            </mesh>
            <mesh position={[0, h * 0.45, d / 2 + 0.01]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[w * 0.3, w * 0.3, 0.04, 22]} />
              <meshPhysicalMaterial color={secondaryColor} roughness={0.1} metalness={0.5} clearcoat={1} />
            </mesh>
          </group>
        );

      case 'water-heater':
        return (
          <group position={[0, 2.05, 0]}>
            <mesh castShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={color} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, d / 2 + 0.008]}>
              <boxGeometry args={[w * 0.4, 0.08, 0.012]} />
              <meshStandardMaterial color={secondaryColor} />
            </mesh>
          </group>
        );

      case 'speaker-tower':
        return (
          <group>
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={color} roughness={0.35} metalness={0.2} />
            </mesh>
            {[0.32, 0.56, 0.82].map((sy, i) => (
              <mesh key={i} position={[0, sy, d / 2 + 0.006]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[i === 2 ? 0.055 : 0.09, i === 2 ? 0.055 : 0.09, 0.015, 16]} />
                <meshStandardMaterial color={secondaryColor} metalness={0.8} roughness={0.25} />
              </mesh>
            ))}
          </group>
        );

      case 'rug':
        return (
          <mesh position={[0, 0.022, 0]} receiveShadow>
            <boxGeometry args={[w, 0.016, d]} />
            <meshStandardMaterial
              map={fabricPbr.map}
              normalMap={fabricPbr.normalMap}
              color={color}
              roughness={0.96}
            />
          </mesh>
        );

      case 'wall-painting':
        return (
          <group position={[0, 1.55, 0]}>
            <mesh castShadow>
              <boxGeometry args={[w, h, 0.04]} />
              <meshStandardMaterial color={color} roughness={0.4} metalness={0.35} />
            </mesh>
            <mesh position={[0, 0, 0.022]}>
              <planeGeometry args={[w - 0.08, h - 0.08]} />
              <meshStandardMaterial map={paintingTex} roughness={0.75} />
            </mesh>
          </group>
        );

      case 'curtain':
        return (
          <group>
            <mesh position={[0, h - 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.018, 0.018, w + 0.14, 10]} />
              <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.25} />
            </mesh>
            {Array.from({ length: 8 }).map((_, i) => (
              <mesh key={i} position={[-w / 2 + 0.12 + (i * (w - 0.24)) / 7, h / 2 - 0.04, 0]} castShadow>
                <cylinderGeometry args={[0.07, 0.08, h - 0.08, 10]} />
                <meshStandardMaterial
                  map={fabricPbr.map}
                  normalMap={fabricPbr.normalMap}
                  color={color}
                  roughness={0.92}
                />
              </mesh>
            ))}
          </group>
        );

      case 'stairs-straight':
      case 'stairs-l':
      case 'stairs-spiral': {
        const steps = 14;
        if (item.type === 'stairs-spiral') {
          return (
            <group>
              <mesh position={[0, h / 2, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.09, h, 14]} />
                <meshStandardMaterial color={secondaryColor} metalness={0.78} roughness={0.3} />
              </mesh>
              {Array.from({ length: steps }).map((_, i) => {
                const a = (i / steps) * Math.PI * 1.85;
                const y = ((i + 1) / steps) * h;
                return (
                  <group key={i} position={[0, y, 0]} rotation={[0, a, 0]}>
                    <mesh position={[w * 0.24, 0, 0]} castShadow receiveShadow>
                      <boxGeometry args={[w * 0.46, 0.055, 0.28]} />
                      <meshStandardMaterial map={woodPbr.map} color={color} roughness={0.5} />
                    </mesh>
                  </group>
                );
              })}
            </group>
          );
        }
        return (
          <group>
            {Array.from({ length: steps }).map((_, i) => {
              const y = ((i + 0.5) / steps) * h;
              const z = -d / 2 + ((i + 0.5) / steps) * d;
              return (
                <mesh key={i} position={[0, y, z]} castShadow receiveShadow>
                  <boxGeometry args={[w, 0.06, d / steps + 0.03]} />
                  <meshStandardMaterial map={woodPbr.map} color={color} roughness={0.5} />
                </mesh>
              );
            })}
            {/* Tempered glass balustrade */}
            <mesh position={[w / 2 - 0.02, h * 0.55, 0]} rotation={[-Math.atan2(h, d), 0, 0]}>
              <boxGeometry args={[0.025, 0.92, Math.hypot(h, d)]} />
              <meshPhysicalMaterial color="#cfe7f5" transparent opacity={0.36} roughness={0.05} clearcoat={1} />
            </mesh>
          </group>
        );
      }

      case 'garden-tree':
        return <RealisticTree position={[0, 0, 0]} scale={h / 3.6} />;

      case 'palm-tree':
        return (
          <group>
            <mesh position={[0, h * 0.42, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.09, 0.16, h * 0.84, 10]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.92} />
            </mesh>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const a = (i * Math.PI * 2) / 8;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(a) * 0.55, h * 0.84, Math.sin(a) * 0.55]}
                  rotation={[0.45 * Math.sin(a), -a, -0.45 * Math.cos(a)]}
                  castShadow
                >
                  <boxGeometry args={[1.15, 0.06, 0.34]} />
                  <meshStandardMaterial color={color} roughness={0.82} />
                </mesh>
              );
            })}
          </group>
        );

      case 'koi-pond':
        return (
          <group>
            {/* Layered natural stone pond rim */}
            <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[w * 0.52, w * 0.56, 0.36, 18]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.88} />
            </mesh>
            {/* Shimmering Koi water surface */}
            <mesh position={[0, 0.37, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[w * 0.46, 24]} />
              <meshPhysicalMaterial map={waterTex} color={color} roughness={0.08} clearcoat={1} />
            </mesh>
            {/* Rockery mountain (Hòn non bộ) */}
            <mesh position={[-w * 0.22, 0.62, -d * 0.12]} castShadow>
              <dodecahedronGeometry args={[0.48, 0]} />
              <meshStandardMaterial color="#57534e" roughness={0.92} flatShading />
            </mesh>
            <mesh position={[-w * 0.06, 0.48, -d * 0.22]} castShadow>
              <dodecahedronGeometry args={[0.32, 0]} />
              <meshStandardMaterial color="#78716c" roughness={0.92} flatShading />
            </mesh>
            {/* Orange/white Koi fish accents */}
            {[
              [0.35, 0.38, 0.25],
              [-0.15, 0.38, 0.42],
              [0.52, 0.38, -0.18],
            ].map(([kx, ky, kz], i) => (
              <mesh key={i} position={[kx, ky, kz]} rotation={[0, i * 1.1, 0]}>
                <boxGeometry args={[0.24, 0.03, 0.07]} />
                <meshStandardMaterial color={i === 1 ? '#ffffff' : '#f97316'} roughness={0.35} />
              </mesh>
            ))}
          </group>
        );

      case 'garden-hedge':
        return (
          <group>
            <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.4, d]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.85} />
            </mesh>
            {[-w * 0.32, 0, w * 0.32].map((bx, i) => (
              <mesh key={i} position={[bx, 0.65, 0]} castShadow receiveShadow>
                <dodecahedronGeometry args={[0.36, 1]} />
                <meshStandardMaterial color={color} roughness={0.88} flatShading />
              </mesh>
            ))}
          </group>
        );

      case 'outdoor-lamp':
        return (
          <group>
            <mesh position={[0, h * 0.45, 0]} castShadow>
              <cylinderGeometry args={[0.045, 0.065, h * 0.85, 10]} />
              <meshStandardMaterial color={color} metalness={0.72} roughness={0.3} />
            </mesh>
            <mesh position={[0, h * 0.92, 0]}>
              <boxGeometry args={[0.22, 0.24, 0.22]} />
              <meshStandardMaterial
                color={secondaryColor}
                emissive="#fbbf24"
                emissiveIntensity={isEvening ? 2.4 : 0.3}
              />
            </mesh>
            {isEvening && (
              <pointLight position={[0, h, 0]} color="#ffd08a" intensity={3.0} distance={7} decay={2} />
            )}
          </group>
        );

      default:
        return (
          <group>
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial map={woodPbr.map} color={color} roughness={0.55} />
            </mesh>
          </group>
        );
    }
  };

  return (
    <group
      position={[item.x, 0.015, item.y]}
      rotation={[0, rotRad, 0]}
      onClick={(e) => {
        if (e.delta > 5) return;
        e.stopPropagation();
        onSelect(item.id);
      }}
    >
      {renderModel()}

      {isSelected && (
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry
            args={[
              Math.max(w, d) * 0.56,
              Math.max(w, d) * 0.62,
              32,
            ]}
          />
          <meshBasicMaterial color="#2563eb" side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};
