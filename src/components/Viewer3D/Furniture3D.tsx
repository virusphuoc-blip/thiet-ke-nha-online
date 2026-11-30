import React from 'react';
import type { FurnitureItem } from '../../types/floorplan';

interface Furniture3DProps {
  item: FurnitureItem;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

const Leg: React.FC<{ pos: [number, number, number]; h: number; r?: number; color?: string }> = ({
  pos,
  h,
  r = 0.025,
  color = '#4a3525',
}) => (
  <mesh position={[pos[0], h / 2, pos[2]]} castShadow receiveShadow>
    <cylinderGeometry args={[r, r * 0.85, h, 10]} />
    <meshStandardMaterial color={color} roughness={0.6} />
  </mesh>
);

export const Furniture3D: React.FC<Furniture3DProps> = ({ item, isSelected, onSelect }) => {
  const { width: w, depth: d, height: h, color, secondaryColor = '#e2e8f0' } = item;
  const rotY = (-item.rotation * Math.PI) / 180;

  const renderModel = () => {
    switch (item.type) {
      // ==================== BEDROOM ====================
      case 'bed-double':
      case 'bed-king':
      case 'bed-single': {
        const frameH = 0.24;
        const legH = 0.1;
        const mattressH = 0.22;
        const pillowCount = item.type === 'bed-single' ? 1 : 2;
        return (
          <group>
            {/* 4 wooden legs */}
            <Leg pos={[-w / 2 + 0.08, 0, -d / 2 + 0.08]} h={legH} r={0.03} color="#4a3525" />
            <Leg pos={[w / 2 - 0.08, 0, -d / 2 + 0.08]} h={legH} r={0.03} color="#4a3525" />
            <Leg pos={[-w / 2 + 0.08, 0, d / 2 - 0.08]} h={legH} r={0.03} color="#4a3525" />
            <Leg pos={[w / 2 - 0.08, 0, d / 2 - 0.08]} h={legH} r={0.03} color="#4a3525" />
            {/* Bed base frame */}
            <mesh position={[0, legH + frameH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, frameH, d]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
            {/* Headboard */}
            <mesh position={[0, h / 2, -d / 2 + 0.05]} castShadow receiveShadow>
              <boxGeometry args={[w + 0.04, h, 0.1]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
            {/* Upholstered headboard cushion */}
            <mesh position={[0, h * 0.62, -d / 2 + 0.11]} castShadow>
              <boxGeometry args={[w - 0.14, h * 0.48, 0.05]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.85} />
            </mesh>
            {/* White mattress */}
            <mesh position={[0, legH + frameH + mattressH / 2 - 0.02, 0.04]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.08, mattressH, d - 0.14]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.88} />
            </mesh>
            {/* Folded blanket / duvet */}
            <mesh
              position={[0, legH + frameH + mattressH + 0.01, d * 0.16]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[w - 0.03, 0.08, d * 0.58]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.9} />
            </mesh>
            {/* Pillows */}
            {Array.from({ length: pillowCount }).map((_, idx) => {
              const px =
                pillowCount === 1
                  ? 0
                  : idx === 0
                    ? -w * 0.23
                    : w * 0.23;
              return (
                <mesh
                  key={idx}
                  position={[px, legH + frameH + mattressH + 0.05, -d / 2 + 0.34]}
                  rotation={[0.18, 0, 0]}
                  castShadow
                >
                  <boxGeometry args={[pillowCount === 1 ? w * 0.58 : w * 0.38, 0.12, 0.36]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.92} />
                </mesh>
              );
            })}
          </group>
        );
      }

      case 'wardrobe': {
        const doors = 3;
        const doorW = (w - 0.06) / doors;
        return (
          <group>
            {/* Main carcass */}
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d - 0.03]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
            {/* Top cornice */}
            <mesh position={[0, h - 0.025, 0.01]} castShadow>
              <boxGeometry args={[w + 0.04, 0.05, d + 0.02]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
            {/* Door panels & metallic handles */}
            {Array.from({ length: doors }).map((_, i) => {
              const dx = -w / 2 + 0.03 + doorW * (i + 0.5);
              return (
                <group key={i}>
                  <mesh position={[dx, h / 2 + 0.02, d / 2 - 0.01]} castShadow>
                    <boxGeometry args={[doorW - 0.015, h - 0.14, 0.024]} />
                    <meshStandardMaterial color={color} roughness={0.48} />
                  </mesh>
                  <mesh position={[dx + (i === 0 ? doorW * 0.35 : -doorW * 0.35), h * 0.5, d / 2 + 0.02]}>
                    <boxGeometry args={[0.02, 0.28, 0.025]} />
                    <meshStandardMaterial color={secondaryColor} metalness={0.75} roughness={0.25} />
                  </mesh>
                </group>
              );
            })}
          </group>
        );
      }

      case 'nightstand': {
        return (
          <group>
            <Leg pos={[-w / 2 + 0.05, 0, -d / 2 + 0.05]} h={0.1} r={0.018} />
            <Leg pos={[w / 2 - 0.05, 0, -d / 2 + 0.05]} h={0.1} r={0.018} />
            <Leg pos={[-w / 2 + 0.05, 0, d / 2 - 0.05]} h={0.1} r={0.018} />
            <Leg pos={[w / 2 - 0.05, 0, d / 2 - 0.05]} h={0.1} r={0.018} />
            <mesh position={[0, 0.1 + (h - 0.1) / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h - 0.1, d]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
            {/* Two drawer fronts + knobs */}
            {[0.24, 0.42].map((dy, i) => (
              <group key={i}>
                <mesh position={[0, dy, d / 2 + 0.008]}>
                  <boxGeometry args={[w - 0.06, 0.15, 0.016]} />
                  <meshStandardMaterial color={color} roughness={0.5} />
                </mesh>
                <mesh position={[0, dy, d / 2 + 0.028]}>
                  <sphereGeometry args={[0.018, 10, 10]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
                </mesh>
              </group>
            ))}
            {/* Small bedside lamp on top */}
            <mesh position={[0, h + 0.06, 0]} castShadow>
              <cylinderGeometry args={[0.04, 0.06, 0.12, 12]} />
              <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.3} />
            </mesh>
            <mesh position={[0, h + 0.18, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.11, 0.15, 16]} />
              <meshStandardMaterial
                color={secondaryColor}
                emissive="#fde68a"
                emissiveIntensity={0.25}
                roughness={0.8}
              />
            </mesh>
          </group>
        );
      }

      case 'vanity-table': {
        const tableH = 0.76;
        return (
          <group>
            <Leg pos={[-w / 2 + 0.05, 0, -d / 2 + 0.05]} h={tableH - 0.14} r={0.02} color="#6e472b" />
            <Leg pos={[w / 2 - 0.05, 0, -d / 2 + 0.05]} h={tableH - 0.14} r={0.02} color="#6e472b" />
            <Leg pos={[-w / 2 + 0.05, 0, d / 2 - 0.05]} h={tableH - 0.14} r={0.02} color="#6e472b" />
            <Leg pos={[w / 2 - 0.05, 0, d / 2 - 0.05]} h={tableH - 0.14} r={0.02} color="#6e472b" />
            {/* Tabletop drawer box */}
            <mesh position={[0, tableH - 0.07, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.14, d]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
            {/* Round mirror */}
            <mesh position={[0, tableH + 0.34, -d / 2 + 0.04]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.26, 0.26, 0.028, 24]} />
              <meshStandardMaterial color="#d4af37" metalness={0.7} roughness={0.25} />
            </mesh>
            <mesh position={[0, tableH + 0.34, -d / 2 + 0.056]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.23, 0.23, 0.01, 24]} />
              <meshStandardMaterial color="#e0f2fe" metalness={0.85} roughness={0.08} />
            </mesh>
            {/* Small stool */}
            <mesh position={[0, 0.22, d * 0.55]} castShadow>
              <cylinderGeometry args={[0.17, 0.15, 0.44, 16]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.85} />
            </mesh>
          </group>
        );
      }

      // ==================== LIVING ROOM ====================
      case 'sofa-3':
      case 'armchair': {
        const armW = item.type === 'armchair' ? 0.14 : 0.18;
        const seats = item.type === 'armchair' ? 1 : 3;
        const innerW = w - armW * 2;
        const seatW = innerW / seats;
        return (
          <group>
            {/* Wooden legs */}
            <Leg pos={[-w / 2 + 0.08, 0, -d / 2 + 0.08]} h={0.12} r={0.025} />
            <Leg pos={[w / 2 - 0.08, 0, -d / 2 + 0.08]} h={0.12} r={0.025} />
            <Leg pos={[-w / 2 + 0.08, 0, d / 2 - 0.08]} h={0.12} r={0.025} />
            <Leg pos={[w / 2 - 0.08, 0, d / 2 - 0.08]} h={0.12} r={0.025} />
            {/* Base frame */}
            <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.2, d]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            {/* Backrest */}
            <mesh position={[0, 0.54, -d / 2 + 0.12]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.58, 0.22]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            {/* Left & Right Armrests */}
            <mesh position={[-w / 2 + armW / 2, 0.44, 0.02]} castShadow receiveShadow>
              <boxGeometry args={[armW, 0.38, d - 0.04]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            <mesh position={[w / 2 - armW / 2, 0.44, 0.02]} castShadow receiveShadow>
              <boxGeometry args={[armW, 0.38, d - 0.04]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            {/* Seat cushions & Back cushions */}
            {Array.from({ length: seats }).map((_, i) => {
              const cx = -innerW / 2 + seatW * (i + 0.5);
              return (
                <group key={i}>
                  <mesh position={[cx, 0.38, 0.08]} castShadow receiveShadow>
                    <boxGeometry args={[seatW - 0.03, 0.14, d - 0.24]} />
                    <meshStandardMaterial color={color} roughness={0.9} />
                  </mesh>
                  <mesh position={[cx, 0.62, -d / 2 + 0.27]} rotation={[-0.14, 0, 0]} castShadow>
                    <boxGeometry args={[seatW - 0.05, 0.36, 0.14]} />
                    <meshStandardMaterial color={color} roughness={0.9} />
                  </mesh>
                </group>
              );
            })}
            {/* Accent throw pillows */}
            <mesh position={[-innerW / 2 + 0.18, 0.56, -0.08]} rotation={[0.1, 0.3, 0.12]} castShadow>
              <boxGeometry args={[0.28, 0.28, 0.1]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.92} />
            </mesh>
            {item.type === 'sofa-3' && (
              <mesh position={[innerW / 2 - 0.18, 0.56, -0.08]} rotation={[0.1, -0.3, -0.12]} castShadow>
                <boxGeometry args={[0.28, 0.28, 0.1]} />
                <meshStandardMaterial color={secondaryColor} roughness={0.92} />
              </mesh>
            )}
          </group>
        );
      }

      case 'sofa-l': {
        const mainD = d * 0.52;
        const chaiseW = w * 0.38;
        return (
          <group>
            {/* Main horizontal section */}
            <mesh position={[0, 0.24, -d / 2 + mainD / 2]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.32, mainD]} />
              <meshStandardMaterial color={color} roughness={0.88} />
            </mesh>
            {/* Backrest */}
            <mesh position={[0, 0.56, -d / 2 + 0.12]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.54, 0.22]} />
              <meshStandardMaterial color={color} roughness={0.88} />
            </mesh>
            {/* Chaise lounge extension on right */}
            <mesh
              position={[w / 2 - chaiseW / 2, 0.24, -d / 2 + d / 2]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[chaiseW, 0.32, d]} />
              <meshStandardMaterial color={color} roughness={0.88} />
            </mesh>
            {/* Armrests */}
            <mesh position={[-w / 2 + 0.09, 0.44, -d / 2 + mainD / 2]} castShadow>
              <boxGeometry args={[0.18, 0.36, mainD]} />
              <meshStandardMaterial color={color} roughness={0.88} />
            </mesh>
            <mesh position={[w / 2 - 0.09, 0.44, -d / 2 + mainD / 2]} castShadow>
              <boxGeometry args={[0.18, 0.36, mainD]} />
              <meshStandardMaterial color={color} roughness={0.88} />
            </mesh>
            {/* Cushions */}
            {[-w * 0.28, 0, w * 0.3].map((cx, i) => (
              <mesh key={i} position={[cx, 0.58, -d / 2 + 0.28]} rotation={[-0.15, 0, 0]} castShadow>
                <boxGeometry args={[w * 0.26, 0.34, 0.14]} />
                <meshStandardMaterial color={secondaryColor} roughness={0.92} />
              </mesh>
            ))}
          </group>
        );
      }

      case 'coffee-table': {
        return (
          <group>
            <Leg pos={[-w / 2 + 0.08, 0, -d / 2 + 0.08]} h={h - 0.04} r={0.022} color="#334155" />
            <Leg pos={[w / 2 - 0.08, 0, -d / 2 + 0.08]} h={h - 0.04} r={0.022} color="#334155" />
            <Leg pos={[-w / 2 + 0.08, 0, d / 2 - 0.08]} h={h - 0.04} r={0.022} color="#334155" />
            <Leg pos={[w / 2 - 0.08, 0, d / 2 - 0.08]} h={h - 0.04} r={0.022} color="#334155" />
            {/* Lower shelf */}
            <mesh position={[0, h * 0.35, 0]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.16, 0.025, d - 0.16]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
            {/* Tabletop */}
            <mesh position={[0, h - 0.02, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.04, d]} />
              <meshStandardMaterial color={color} roughness={0.42} />
            </mesh>
            {/* Decor book & cup */}
            <mesh position={[-w * 0.18, h + 0.02, 0.04]} rotation={[0, 0.2, 0]} castShadow>
              <boxGeometry args={[0.24, 0.035, 0.18]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.7} />
            </mesh>
            <mesh position={[w * 0.2, h + 0.05, -0.05]} castShadow>
              <cylinderGeometry args={[0.045, 0.038, 0.1, 14]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.3} />
            </mesh>
          </group>
        );
      }

      case 'tv-stand': {
        const cabH = 0.48;
        return (
          <group>
            <Leg pos={[-w / 2 + 0.08, 0, -d / 2 + 0.06]} h={0.12} r={0.02} color="#1e293b" />
            <Leg pos={[w / 2 - 0.08, 0, -d / 2 + 0.06]} h={0.12} r={0.02} color="#1e293b" />
            <Leg pos={[-w / 2 + 0.08, 0, d / 2 - 0.06]} h={0.12} r={0.02} color="#1e293b" />
            <Leg pos={[w / 2 - 0.08, 0, d / 2 - 0.06]} h={0.12} r={0.02} color="#1e293b" />
            {/* Credenza body */}
            <mesh position={[0, 0.12 + (cabH - 0.12) / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, cabH - 0.12, d]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
            {/* TV Stand Neck */}
            <mesh position={[0, cabH + 0.06, -0.02]} castShadow>
              <boxGeometry args={[0.14, 0.12, 0.05]} />
              <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
            </mesh>
            {/* Flat-Screen TV */}
            <mesh position={[0, cabH + 0.44, -0.02]} castShadow>
              <boxGeometry args={[w * 0.72, 0.68, 0.04]} />
              <meshStandardMaterial color="#0f172a" roughness={0.25} metalness={0.4} />
            </mesh>
            {/* Screen display sheen */}
            <mesh position={[0, cabH + 0.44, 0.004]}>
              <boxGeometry args={[w * 0.68, 0.62, 0.005]} />
              <meshStandardMaterial color="#1e293b" roughness={0.12} metalness={0.65} />
            </mesh>
          </group>
        );
      }

      case 'rug': {
        return (
          <group>
            <mesh position={[0, 0.02, 0]} receiveShadow>
              <boxGeometry args={[w, 0.016, d]} />
              <meshStandardMaterial color={color} roughness={0.96} />
            </mesh>
            <mesh position={[0, 0.022, 0]} receiveShadow>
              <boxGeometry args={[w * 0.86, 0.015, d * 0.82]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.96} />
            </mesh>
          </group>
        );
      }

      case 'potted-plant': {
        const r = Math.min(w, d) / 2;
        return (
          <group>
            {/* Ceramic pot */}
            <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[r * 0.78, r * 0.56, 0.44, 18]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.4} />
            </mesh>
            {/* Soil */}
            <mesh position={[0, 0.43, 0]}>
              <cylinderGeometry args={[r * 0.72, r * 0.72, 0.03, 16]} />
              <meshStandardMaterial color="#4a3728" roughness={0.95} />
            </mesh>
            {/* Trunk / stems */}
            <mesh position={[0, 0.72, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.035, 0.6, 8]} />
              <meshStandardMaterial color="#5c4033" roughness={0.85} />
            </mesh>
            {/* Layered lush foliage spheres */}
            <mesh position={[0, h * 0.76, 0]} castShadow>
              <dodecahedronGeometry args={[r * 0.92, 1]} />
              <meshStandardMaterial color={color} roughness={0.82} />
            </mesh>
            <mesh position={[r * 0.42, h * 0.66, r * 0.25]} castShadow>
              <dodecahedronGeometry args={[r * 0.6, 1]} />
              <meshStandardMaterial color="#4f9a5f" roughness={0.82} />
            </mesh>
            <mesh position={[-r * 0.38, h * 0.64, -r * 0.2]} castShadow>
              <dodecahedronGeometry args={[r * 0.58, 1]} />
              <meshStandardMaterial color="#346b40" roughness={0.82} />
            </mesh>
          </group>
        );
      }

      // ==================== DINING ROOM ====================
      case 'dining-table-6': {
        return (
          <group>
            {/* 4 Table legs */}
            <Leg pos={[-w / 2 + 0.1, 0, -d / 2 + 0.1]} h={h - 0.04} r={0.032} color="#5c3c24" />
            <Leg pos={[w / 2 - 0.1, 0, -d / 2 + 0.1]} h={h - 0.04} r={0.032} color="#5c3c24" />
            <Leg pos={[-w / 2 + 0.1, 0, d / 2 - 0.1]} h={h - 0.04} r={0.032} color="#5c3c24" />
            <Leg pos={[w / 2 - 0.1, 0, d / 2 - 0.1]} h={h - 0.04} r={0.032} color="#5c3c24" />
            {/* Tabletop */}
            <mesh position={[0, h - 0.025, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.05, d]} />
              <meshStandardMaterial color={color} roughness={0.45} />
            </mesh>
            {/* 6 Dining chairs tucked neatly */}
            {[-w * 0.3, 0, w * 0.3].map((cx, idx) => (
              <React.Fragment key={idx}>
                {[-1, 1].map((side) => (
                  <group key={side} position={[cx, 0, side * (d / 2 + 0.14)]}>
                    <mesh position={[0, 0.45, 0]} castShadow>
                      <boxGeometry args={[0.4, 0.05, 0.38]} />
                      <meshStandardMaterial color={secondaryColor} roughness={0.8} />
                    </mesh>
                    <mesh position={[0, 0.68, side * 0.17]} castShadow>
                      <boxGeometry args={[0.38, 0.42, 0.04]} />
                      <meshStandardMaterial color={color} roughness={0.55} />
                    </mesh>
                    <Leg pos={[-0.16, 0, -0.14]} h={0.44} r={0.016} />
                    <Leg pos={[0.16, 0, -0.14]} h={0.44} r={0.016} />
                    <Leg pos={[-0.16, 0, 0.14]} h={0.44} r={0.016} />
                    <Leg pos={[0.16, 0, 0.14]} h={0.44} r={0.016} />
                  </group>
                ))}
              </React.Fragment>
            ))}
          </group>
        );
      }

      case 'dining-table-round': {
        const r = Math.min(w, d) / 2;
        return (
          <group>
            {/* Central pedestal */}
            <mesh position={[0, 0.03, 0]} castShadow>
              <cylinderGeometry args={[r * 0.45, r * 0.5, 0.06, 20]} />
              <meshStandardMaterial color="#4a3525" roughness={0.55} />
            </mesh>
            <mesh position={[0, h / 2, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.09, h - 0.06, 16]} />
              <meshStandardMaterial color="#4a3525" roughness={0.55} />
            </mesh>
            {/* Round tabletop */}
            <mesh position={[0, h - 0.025, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[r * 0.85, r * 0.85, 0.05, 28]} />
              <meshStandardMaterial color={color} roughness={0.45} />
            </mesh>
            {/* 4 chairs */}
            {[0, 1, 2, 3].map((i) => {
              const ang = (i * Math.PI) / 2;
              return (
                <group
                  key={i}
                  position={[Math.cos(ang) * (r * 0.92), 0, Math.sin(ang) * (r * 0.92)]}
                  rotation={[0, -ang + Math.PI / 2, 0]}
                >
                  <mesh position={[0, 0.45, 0]} castShadow>
                    <boxGeometry args={[0.38, 0.05, 0.36]} />
                    <meshStandardMaterial color={secondaryColor} roughness={0.85} />
                  </mesh>
                  <mesh position={[0, 0.67, 0.16]} castShadow>
                    <boxGeometry args={[0.36, 0.4, 0.04]} />
                    <meshStandardMaterial color={color} roughness={0.55} />
                  </mesh>
                  <Leg pos={[-0.14, 0, -0.14]} h={0.44} r={0.015} />
                  <Leg pos={[0.14, 0, -0.14]} h={0.44} r={0.015} />
                  <Leg pos={[-0.14, 0, 0.14]} h={0.44} r={0.015} />
                  <Leg pos={[0.14, 0, 0.14]} h={0.44} r={0.015} />
                </group>
              );
            })}
          </group>
        );
      }

      case 'dining-chair': {
        return (
          <group>
            <Leg pos={[-w / 2 + 0.05, 0, -d / 2 + 0.05]} h={0.45} r={0.018} />
            <Leg pos={[w / 2 - 0.05, 0, -d / 2 + 0.05]} h={0.45} r={0.018} />
            <Leg pos={[-w / 2 + 0.05, 0, d / 2 - 0.05]} h={0.45} r={0.018} />
            <Leg pos={[w / 2 - 0.05, 0, d / 2 - 0.05]} h={0.45} r={0.018} />
            <mesh position={[0, 0.46, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.055, d]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.68, -d / 2 + 0.03]} castShadow>
              <boxGeometry args={[w - 0.04, 0.42, 0.045]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
          </group>
        );
      }

      case 'buffet-cabinet':
      case 'bathroom-cabinet': {
        return (
          <group>
            <Leg pos={[-w / 2 + 0.06, 0, -d / 2 + 0.06]} h={0.12} r={0.02} />
            <Leg pos={[w / 2 - 0.06, 0, -d / 2 + 0.06]} h={0.12} r={0.02} />
            <Leg pos={[-w / 2 + 0.06, 0, d / 2 - 0.06]} h={0.12} r={0.02} />
            <Leg pos={[w / 2 - 0.06, 0, d / 2 - 0.06]} h={0.12} r={0.02} />
            <mesh position={[0, 0.12 + (h - 0.12) / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h - 0.12, d]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
            {/* Door seams & handles */}
            {[-w * 0.22, w * 0.22].map((dx, i) => (
              <mesh key={i} position={[dx, h * 0.56, d / 2 + 0.015]}>
                <boxGeometry args={[0.02, 0.18, 0.02]} />
                <meshStandardMaterial color={secondaryColor} metalness={0.75} roughness={0.25} />
              </mesh>
            ))}
          </group>
        );
      }

      case 'bar-counter':
      case 'kitchen-island': {
        return (
          <group>
            {/* Main island/bar base */}
            <mesh position={[0, (h - 0.05) / 2, -0.05]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.08, h - 0.05, d - 0.18]} />
              <meshStandardMaterial color={color} roughness={0.5} />
            </mesh>
            {/* Stone countertop overhang */}
            <mesh position={[0, h - 0.025, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.05, d]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.28} metalness={0.08} />
            </mesh>
            {/* 2 Bar stools tucked on front side */}
            {[-w * 0.25, w * 0.25].map((sx, idx) => (
              <group key={idx} position={[sx, 0, d / 2 + 0.16]}>
                <mesh position={[0, 0.34, 0]} castShadow>
                  <cylinderGeometry args={[0.022, 0.022, 0.66, 10]} />
                  <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0.02, 0]}>
                  <cylinderGeometry args={[0.16, 0.16, 0.03, 16]} />
                  <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
                </mesh>
                <mesh position={[0, 0.68, 0]} castShadow>
                  <cylinderGeometry args={[0.17, 0.16, 0.06, 18]} />
                  <meshStandardMaterial color={secondaryColor} roughness={0.7} />
                </mesh>
              </group>
            ))}
          </group>
        );
      }

      // ==================== KITCHEN ====================
      case 'kitchen-counter-sink': {
        return (
          <group>
            {/* Base cabinetry */}
            <mesh position={[0, (h - 0.05) / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h - 0.05, d]} />
              <meshStandardMaterial color={color} roughness={0.45} />
            </mesh>
            {/* Countertop */}
            <mesh position={[0, h - 0.025, 0.01]} castShadow receiveShadow>
              <boxGeometry args={[w + 0.02, 0.05, d + 0.02]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.3} metalness={0.08} />
            </mesh>
            {/* Recessed stainless sink */}
            <mesh position={[0, h + 0.004, 0.02]}>
              <boxGeometry args={[w * 0.32, 0.015, d * 0.64]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
            </mesh>
            {/* Curved faucet */}
            <mesh position={[0, h + 0.14, -d * 0.32]} castShadow>
              <cylinderGeometry args={[0.016, 0.018, 0.28, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
            </mesh>
            <mesh position={[0, h + 0.27, -d * 0.22]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 0.18, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.18} />
            </mesh>
            {/* Cabinet handles */}
            {[-w * 0.34, -w * 0.12, w * 0.12, w * 0.34].map((hx, i) => (
              <mesh key={i} position={[hx, h * 0.68, d / 2 + 0.015]}>
                <boxGeometry args={[0.14, 0.018, 0.02]} />
                <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.25} />
              </mesh>
            ))}
          </group>
        );
      }

      case 'kitchen-stove': {
        const counterH = 0.88;
        return (
          <group>
            {/* Lower oven cabinet */}
            <mesh position={[0, counterH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, counterH, d]} />
              <meshStandardMaterial color={color} roughness={0.45} />
            </mesh>
            {/* Oven glass door */}
            <mesh position={[0, 0.44, d / 2 + 0.01]}>
              <boxGeometry args={[w * 0.78, 0.48, 0.02]} />
              <meshStandardMaterial color="#1e293b" roughness={0.2} metalness={0.5} />
            </mesh>
            {/* Black glass induction cooktop */}
            <mesh position={[0, counterH + 0.012, 0]}>
              <boxGeometry args={[w * 0.88, 0.02, d * 0.84]} />
              <meshStandardMaterial color="#0f172a" roughness={0.15} metalness={0.3} />
            </mesh>
            {/* 4 Burner rings */}
            {[-0.2, 0.2].map((bx) =>
              [-0.14, 0.14].map((bz) => (
                <mesh key={`${bx}_${bz}`} position={[bx, counterH + 0.024, bz]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.06, 0.085, 20]} />
                  <meshStandardMaterial color="#64748b" />
                </mesh>
              )),
            )}
            {/* Overhead stainless chimney range hood */}
            <mesh position={[0, 1.68, -0.02]} castShadow>
              <boxGeometry args={[w, 0.14, d * 0.85]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh position={[0, 2.0, -d * 0.18]} castShadow>
              <boxGeometry args={[w * 0.36, 0.54, d * 0.45]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
            </mesh>
          </group>
        );
      }

      case 'fridge': {
        return (
          <group>
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={color} metalness={0.55} roughness={0.28} />
            </mesh>
            {/* Center vertical door seam */}
            <mesh position={[0, h / 2, d / 2 + 0.005]}>
              <boxGeometry args={[0.012, h - 0.06, 0.01]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
            {/* Vertical metallic handles */}
            <mesh position={[-0.06, h * 0.55, d / 2 + 0.025]}>
              <boxGeometry args={[0.022, 0.56, 0.03]} />
              <meshStandardMaterial color={secondaryColor} metalness={0.85} roughness={0.2} />
            </mesh>
            <mesh position={[0.06, h * 0.55, d / 2 + 0.025]}>
              <boxGeometry args={[0.022, 0.56, 0.03]} />
              <meshStandardMaterial color={secondaryColor} metalness={0.85} roughness={0.2} />
            </mesh>
            {/* Water dispenser recess */}
            <mesh position={[-w * 0.25, h * 0.62, d / 2 + 0.006]}>
              <boxGeometry args={[0.18, 0.26, 0.012]} />
              <meshStandardMaterial color="#1e293b" roughness={0.3} />
            </mesh>
          </group>
        );
      }

      case 'washing-machine': {
        return (
          <group>
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={color} roughness={0.35} />
            </mesh>
            {/* Control panel */}
            <mesh position={[0, h - 0.1, d / 2 + 0.008]}>
              <boxGeometry args={[w - 0.06, 0.12, 0.015]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.3} />
            </mesh>
            {/* Circular front-load drum door */}
            <mesh position={[0, h * 0.44, d / 2 + 0.01]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[w * 0.34, w * 0.34, 0.04, 24]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
            </mesh>
            <mesh position={[0, h * 0.44, d / 2 + 0.026]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[w * 0.24, w * 0.24, 0.02, 24]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.15} metalness={0.4} />
            </mesh>
          </group>
        );
      }

      // ==================== BATHROOM ====================
      case 'toilet': {
        return (
          <group>
            {/* Rear water tank */}
            <mesh position={[0, 0.52, -d / 2 + 0.12]} castShadow receiveShadow>
              <boxGeometry args={[w * 0.92, 0.44, 0.22]} />
              <meshStandardMaterial color={color} roughness={0.18} />
            </mesh>
            {/* Pedestal base */}
            <mesh position={[0, 0.18, 0.06]} castShadow receiveShadow>
              <cylinderGeometry args={[w * 0.34, w * 0.3, 0.36, 18]} />
              <meshStandardMaterial color={color} roughness={0.18} />
            </mesh>
            {/* Contoured bowl & seat */}
            <mesh position={[0, 0.39, 0.1]} castShadow>
              <cylinderGeometry args={[w * 0.44, w * 0.36, 0.12, 20]} />
              <meshStandardMaterial color={color} roughness={0.15} />
            </mesh>
            {/* Chrome flush button */}
            <mesh position={[0, 0.75, -d / 2 + 0.12]}>
              <cylinderGeometry args={[0.028, 0.028, 0.015, 14]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.15} />
            </mesh>
          </group>
        );
      }

      case 'bathroom-sink': {
        return (
          <group>
            {/* Vanity cabinet */}
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.68, d]} />
              <meshStandardMaterial color={color} roughness={0.35} />
            </mesh>
            {/* Ceramic washbasin */}
            <mesh position={[0, 0.8, 0.02]} castShadow>
              <cylinderGeometry args={[w * 0.28, w * 0.22, 0.12, 20]} />
              <meshStandardMaterial color="#ffffff" roughness={0.15} />
            </mesh>
            {/* Faucet */}
            <mesh position={[0, 0.88, -d * 0.3]}>
              <cylinderGeometry args={[0.015, 0.018, 0.16, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.15} />
            </mesh>
            {/* Wall-mounted framed mirror */}
            <mesh position={[0, 1.46, -d / 2 + 0.03]} castShadow>
              <boxGeometry args={[w * 0.86, 0.68, 0.03]} />
              <meshStandardMaterial color={secondaryColor} metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, 1.46, -d / 2 + 0.048]}>
              <boxGeometry args={[w * 0.78, 0.6, 0.01]} />
              <meshStandardMaterial color="#e0f2fe" metalness={0.9} roughness={0.08} />
            </mesh>
          </group>
        );
      }

      case 'bathtub': {
        return (
          <group>
            {/* Outer sculpted tub walls */}
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={color} roughness={0.18} />
            </mesh>
            {/* Recessed water/interior surface */}
            <mesh position={[0, h - 0.03, 0]}>
              <boxGeometry args={[w - 0.18, 0.04, d - 0.18]} />
              <meshStandardMaterial color="#bae6fd" roughness={0.12} metalness={0.1} />
            </mesh>
            {/* Chrome faucet */}
            <mesh position={[-w / 2 + 0.1, h + 0.08, 0]}>
              <cylinderGeometry args={[0.018, 0.022, 0.16, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.15} />
            </mesh>
          </group>
        );
      }

      case 'shower-cabin': {
        return (
          <group>
            {/* White shower tray */}
            <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.1, d]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.25} />
            </mesh>
            {/* Two clear glass walls */}
            <mesh position={[0, h / 2, d / 2 - 0.02]}>
              <boxGeometry args={[w, h - 0.1, 0.02]} />
              <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.32} roughness={0.08} />
            </mesh>
            <mesh position={[w / 2 - 0.02, h / 2, 0]}>
              <boxGeometry args={[0.02, h - 0.1, d]} />
              <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.32} roughness={0.08} />
            </mesh>
            {/* Chrome vertical shower column + rain head */}
            <mesh position={[0, 1.15, -d / 2 + 0.06]}>
              <cylinderGeometry args={[0.016, 0.016, 1.7, 10]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.15} />
            </mesh>
            <mesh position={[0, 1.96, -d / 2 + 0.24]}>
              <cylinderGeometry args={[0.11, 0.09, 0.025, 18]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.15} />
            </mesh>
          </group>
        );
      }

      // ==================== OFFICE ====================
      case 'office-desk':
      case 'corner-desk': {
        return (
          <group>
            {item.type === 'corner-desk' ? (
              <>
                <mesh position={[0, h - 0.025, -d / 2 + 0.32]} castShadow receiveShadow>
                  <boxGeometry args={[w, 0.045, 0.64]} />
                  <meshStandardMaterial color={color} roughness={0.48} />
                </mesh>
                <mesh position={[w / 2 - 0.32, h - 0.025, 0]} castShadow receiveShadow>
                  <boxGeometry args={[0.64, 0.045, d]} />
                  <meshStandardMaterial color={color} roughness={0.48} />
                </mesh>
                <Leg pos={[-w / 2 + 0.06, 0, -d / 2 + 0.06]} h={h - 0.04} r={0.024} color="#1e293b" />
                <Leg pos={[w / 2 - 0.06, 0, -d / 2 + 0.06]} h={h - 0.04} r={0.024} color="#1e293b" />
                <Leg pos={[w / 2 - 0.06, 0, d / 2 - 0.06]} h={h - 0.04} r={0.024} color="#1e293b" />
                <Leg pos={[-w / 2 + 0.06, 0, -d / 2 + 0.58]} h={h - 0.04} r={0.024} color="#1e293b" />
              </>
            ) : (
              <>
                <mesh position={[0, h - 0.025, 0]} castShadow receiveShadow>
                  <boxGeometry args={[w, 0.045, d]} />
                  <meshStandardMaterial color={color} roughness={0.48} />
                </mesh>
                <Leg pos={[-w / 2 + 0.06, 0, -d / 2 + 0.06]} h={h - 0.04} r={0.024} color="#1e293b" />
                <Leg pos={[w / 2 - 0.06, 0, -d / 2 + 0.06]} h={h - 0.04} r={0.024} color="#1e293b" />
                <Leg pos={[-w / 2 + 0.06, 0, d / 2 - 0.06]} h={h - 0.04} r={0.024} color="#1e293b" />
                <Leg pos={[w / 2 - 0.06, 0, d / 2 - 0.06]} h={h - 0.04} r={0.024} color="#1e293b" />
              </>
            )}
            {/* Monitor + Stand + Keyboard */}
            <mesh position={[0, h + 0.08, -d / 2 + 0.18]} castShadow>
              <boxGeometry args={[0.05, 0.16, 0.04]} />
              <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, h + 0.28, -d / 2 + 0.18]} castShadow>
              <boxGeometry args={[0.56, 0.34, 0.025]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.2} metalness={0.4} />
            </mesh>
            <mesh position={[0, h + 0.015, -d / 2 + 0.42]}>
              <boxGeometry args={[0.38, 0.018, 0.14]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
          </group>
        );
      }

      case 'office-chair': {
        return (
          <group>
            {/* 5-star base & gas lift */}
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.28, 0.3, 0.05, 5]} />
              <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.26, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.4, 10]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
            </mesh>
            {/* Seat */}
            <mesh position={[0, 0.47, 0]} castShadow>
              <boxGeometry args={[w * 0.78, 0.08, d * 0.78]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            {/* High ergonomic backrest */}
            <mesh position={[0, 0.82, -d * 0.32]} rotation={[-0.1, 0, 0]} castShadow>
              <boxGeometry args={[w * 0.72, 0.62, 0.07]} />
              <meshStandardMaterial color={color} roughness={0.85} />
            </mesh>
            {/* Armrests */}
            {[-w * 0.38, w * 0.38].map((ax, i) => (
              <mesh key={i} position={[ax, 0.63, -0.02]} castShadow>
                <boxGeometry args={[0.06, 0.04, d * 0.55]} />
                <meshStandardMaterial color={secondaryColor} roughness={0.5} />
              </mesh>
            ))}
          </group>
        );
      }

      case 'bookshelf': {
        const shelves = 5;
        return (
          <group>
            {/* Left & Right side panels */}
            <mesh position={[-w / 2 + 0.02, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.04, h, d]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
            <mesh position={[w / 2 - 0.02, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.04, h, d]} />
              <meshStandardMaterial color={color} roughness={0.55} />
            </mesh>
            {/* Back panel */}
            <mesh position={[0, h / 2, -d / 2 + 0.015]} receiveShadow>
              <boxGeometry args={[w, h, 0.025]} />
              <meshStandardMaterial color={color} roughness={0.6} />
            </mesh>
            {/* Shelves + colorful book clusters */}
            {Array.from({ length: shelves + 1 }).map((_, idx) => {
              const sy = 0.04 + (idx * (h - 0.08)) / shelves;
              return (
                <group key={idx}>
                  <mesh position={[0, sy, 0]} castShadow receiveShadow>
                    <boxGeometry args={[w - 0.06, 0.03, d - 0.02]} />
                    <meshStandardMaterial color={color} roughness={0.52} />
                  </mesh>
                  {idx < shelves && (
                    <>
                      <mesh position={[-w * 0.25, sy + 0.14, 0.02]} castShadow>
                        <boxGeometry args={[w * 0.26, 0.24, d * 0.65]} />
                        <meshStandardMaterial
                          color={idx % 2 === 0 ? '#3b82f6' : '#d97706'}
                          roughness={0.75}
                        />
                      </mesh>
                      <mesh position={[w * 0.18, sy + 0.12, 0.02]} castShadow>
                        <boxGeometry args={[w * 0.22, 0.2, d * 0.62]} />
                        <meshStandardMaterial
                          color={idx % 2 === 0 ? '#10b981' : '#6366f1'}
                          roughness={0.75}
                        />
                      </mesh>
                    </>
                  )}
                </group>
              );
            })}
          </group>
        );
      }

      case 'floor-lamp': {
        return (
          <group>
            {/* Heavy circular base */}
            <mesh position={[0, 0.02, 0]} castShadow>
              <cylinderGeometry args={[0.16, 0.18, 0.04, 20]} />
              <meshStandardMaterial color={secondaryColor} metalness={0.6} roughness={0.3} />
            </mesh>
            {/* Tall slender metal pole */}
            <mesh position={[0, h * 0.45, 0]} castShadow>
              <cylinderGeometry args={[0.014, 0.016, h * 0.86, 12]} />
              <meshStandardMaterial color={secondaryColor} metalness={0.7} roughness={0.25} />
            </mesh>
            {/* Warm glowing fabric lampshade */}
            <mesh position={[0, h - 0.16, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.21, 0.3, 22, 1, true]} />
              <meshStandardMaterial
                color={color}
                emissive="#fde68a"
                emissiveIntensity={0.45}
                roughness={0.85}
                side={2}
              />
            </mesh>
          </group>
        );
      }

      // ==================== OUTDOOR ====================
      case 'outdoor-lounge': {
        return (
          <group>
            {/* Central teak outdoor coffee table */}
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[w * 0.46, 0.04, d * 0.46]} />
              <meshStandardMaterial color={color} roughness={0.65} />
            </mesh>
            <Leg pos={[-w * 0.2, 0, -d * 0.2]} h={0.4} r={0.022} color={color} />
            <Leg pos={[w * 0.2, 0, -d * 0.2]} h={0.4} r={0.022} color={color} />
            <Leg pos={[-w * 0.2, 0, d * 0.2]} h={0.4} r={0.022} color={color} />
            <Leg pos={[w * 0.2, 0, d * 0.2]} h={0.4} r={0.022} color={color} />
            {/* 2 lounge armchairs facing each other */}
            {[-w * 0.36, w * 0.36].map((cx, idx) => (
              <group key={idx} position={[cx, 0, 0]} rotation={[0, idx === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
                <mesh position={[0, 0.36, 0]} castShadow>
                  <boxGeometry args={[0.62, 0.1, 0.58]} />
                  <meshStandardMaterial color={secondaryColor} roughness={0.88} />
                </mesh>
                <mesh position={[0, 0.6, -0.26]} rotation={[-0.18, 0, 0]} castShadow>
                  <boxGeometry args={[0.6, 0.42, 0.08]} />
                  <meshStandardMaterial color={secondaryColor} roughness={0.88} />
                </mesh>
                <Leg pos={[-0.26, 0, -0.24]} h={0.34} r={0.022} color={color} />
                <Leg pos={[0.26, 0, -0.24]} h={0.34} r={0.022} color={color} />
                <Leg pos={[-0.26, 0, 0.24]} h={0.34} r={0.022} color={color} />
                <Leg pos={[0.26, 0, 0.24]} h={0.34} r={0.022} color={color} />
              </group>
            ))}
          </group>
        );
      }

      case 'garden-tree': {
        const r = Math.min(w, d) / 2;
        return (
          <group>
            {/* Natural tree trunk & primary branches */}
            <mesh position={[0, h * 0.32, 0]} castShadow>
              <cylinderGeometry args={[0.075, 0.13, h * 0.64, 10]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.92} />
            </mesh>
            <mesh position={[0.18, h * 0.54, 0.1]} rotation={[0.2, 0, -0.45]} castShadow>
              <cylinderGeometry args={[0.035, 0.06, 0.65, 8]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.92} />
            </mesh>
            <mesh position={[-0.16, h * 0.52, -0.12]} rotation={[-0.22, 0, 0.42]} castShadow>
              <cylinderGeometry args={[0.035, 0.06, 0.62, 8]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.92} />
            </mesh>
            {/* Layered organic canopy clusters (architectural realistic greenery) */}
            <mesh position={[0, h * 0.78, 0]} castShadow receiveShadow>
              <icosahedronGeometry args={[r * 0.92, 2]} />
              <meshStandardMaterial color={color} roughness={0.88} />
            </mesh>
            <mesh position={[r * 0.46, h * 0.68, r * 0.28]} castShadow>
              <icosahedronGeometry args={[r * 0.66, 2]} />
              <meshStandardMaterial color="#517d4a" roughness={0.88} />
            </mesh>
            <mesh position={[-r * 0.44, h * 0.66, -r * 0.24]} castShadow>
              <icosahedronGeometry args={[r * 0.64, 2]} />
              <meshStandardMaterial color="#3b6137" roughness={0.88} />
            </mesh>
            <mesh position={[0.08, h * 0.92, -0.12]} castShadow>
              <icosahedronGeometry args={[r * 0.56, 2]} />
              <meshStandardMaterial color="#5d8a55" roughness={0.88} />
            </mesh>
          </group>
        );
      }

      case 'garden-hedge': {
        return (
          <group>
            {/* Architectural stone planter box */}
            <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.32, d]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.78} />
            </mesh>
            {/* Trimmed boxwood hedge & shrubs */}
            <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[w - 0.1, h - 0.3, d - 0.08]} />
              <meshStandardMaterial color={color} roughness={0.92} />
            </mesh>
            {[-w * 0.32, 0, w * 0.32].map((sx, idx) => (
              <mesh key={idx} position={[sx, h - 0.05, 0]} castShadow>
                <icosahedronGeometry args={[d * 0.42, 1]} />
                <meshStandardMaterial color="#568550" roughness={0.9} />
              </mesh>
            ))}
          </group>
        );
      }

      case 'outdoor-lamp': {
        return (
          <group>
            <mesh position={[0, 0.04, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.12, 0.08, 12]} />
              <meshStandardMaterial color={color} metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh position={[0, h * 0.42, 0]} castShadow>
              <cylinderGeometry args={[0.045, 0.05, h * 0.72, 12]} />
              <meshStandardMaterial color={color} metalness={0.6} roughness={0.35} />
            </mesh>
            <mesh position={[0, h * 0.84, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 0.22, 14]} />
              <meshStandardMaterial
                color={secondaryColor}
                emissive="#fbbf24"
                emissiveIntensity={0.85}
                roughness={0.3}
              />
            </mesh>
            <mesh position={[0, h - 0.02, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.08, 0.05, 14]} />
              <meshStandardMaterial color={color} metalness={0.6} roughness={0.35} />
            </mesh>
          </group>
        );
      }

      case 'sun-lounger': {
        return (
          <group>
            <Leg pos={[-w / 2 + 0.06, 0, -d / 2 + 0.15]} h={0.28} r={0.02} color={color} />
            <Leg pos={[w / 2 - 0.06, 0, -d / 2 + 0.15]} h={0.28} r={0.02} color={color} />
            <Leg pos={[-w / 2 + 0.06, 0, d / 2 - 0.15]} h={0.28} r={0.02} color={color} />
            <Leg pos={[w / 2 - 0.06, 0, d / 2 - 0.15]} h={0.28} r={0.02} color={color} />
            {/* Slatted wood frame */}
            <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, 0.06, d]} />
              <meshStandardMaterial color={color} roughness={0.62} />
            </mesh>
            {/* Flat cushion */}
            <mesh position={[0, 0.36, d * 0.14]} castShadow>
              <boxGeometry args={[w - 0.06, 0.08, d * 0.65]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.88} />
            </mesh>
            {/* Reclined backrest */}
            <mesh position={[0, 0.52, -d * 0.3]} rotation={[0.45, 0, 0]} castShadow>
              <boxGeometry args={[w - 0.06, 0.08, d * 0.34]} />
              <meshStandardMaterial color={secondaryColor} roughness={0.88} />
            </mesh>
          </group>
        );
      }

      case 'garden-gazebo': {
        const beamCount = 7;
        return (
          <group>
            {/* 4 sturdy pergola posts */}
            {[
              [-w / 2 + 0.08, -d / 2 + 0.08],
              [w / 2 - 0.08, -d / 2 + 0.08],
              [-w / 2 + 0.08, d / 2 - 0.08],
              [w / 2 - 0.08, d / 2 - 0.08],
            ].map(([px, pz], idx) => (
              <mesh key={idx} position={[px, h / 2, pz]} castShadow receiveShadow>
                <boxGeometry args={[0.11, h, 0.11]} />
                <meshStandardMaterial color={color} roughness={0.58} />
              </mesh>
            ))}
            {/* Perimeter top beams */}
            <mesh position={[0, h - 0.06, -d / 2 + 0.08]} castShadow>
              <boxGeometry args={[w + 0.25, 0.14, 0.12]} />
              <meshStandardMaterial color={color} roughness={0.58} />
            </mesh>
            <mesh position={[0, h - 0.06, d / 2 - 0.08]} castShadow>
              <boxGeometry args={[w + 0.25, 0.14, 0.12]} />
              <meshStandardMaterial color={color} roughness={0.58} />
            </mesh>
            {/* Overhead sun-shading wooden slats */}
            {Array.from({ length: beamCount }).map((_, i) => {
              const bx = -w / 2 + (i * w) / (beamCount - 1);
              return (
                <mesh key={i} position={[bx, h + 0.04, 0]} castShadow>
                  <boxGeometry args={[0.06, 0.1, d + 0.25]} />
                  <meshStandardMaterial color={color} roughness={0.55} />
                </mesh>
              );
            })}
          </group>
        );
      }

      default: {
        return (
          <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial color={color} roughness={0.6} />
          </mesh>
        );
      }
    }
  };

  return (
    <group
      position={[item.x, 0, item.y]}
      rotation={[0, rotY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item.id);
      }}
    >
      {renderModel()}

      {/* Selection ring highlight on floor */}
      {isSelected && (
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry
            args={[Math.max(w, d) * 0.56, Math.max(w, d) * 0.62, 32]}
          />
          <meshBasicMaterial color="#4f46e5" transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  );
};
