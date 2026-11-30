import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Grid } from '@react-three/drei';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Footprints,
  Layers,
  Moon,
  Sun,
  Sunset,
} from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import type { CameraPreset, LightingMood } from '../../types/floorplan';
import { downloadDataUrl, register3DExporter } from '../../utils/exportRegistry';
import { getPlanBounds } from '../../utils/geometry';
import { CameraRig } from './CameraRig';
import { Furniture3D } from './Furniture3D';
import { RoomFloor3D } from './RoomFloor3D';
import { Wall3D } from './Wall3D';

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'overview', label: 'Toàn cảnh' },
  { id: 'isometric', label: 'Góc chéo' },
  { id: 'top', label: 'Từ trên xuống' },
  { id: 'front', label: 'Mặt tiền' },
  { id: 'interior', label: 'Nội thất' },
];

const LIGHTING_CONFIG: Record<
  LightingMood,
  {
    bg: string;
    fog: string;
    ambient: number;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
  }
> = {
  day: {
    bg: '#dbeafe',
    fog: '#e2e8f0',
    ambient: 0.55,
    sunColor: '#fffbf0',
    sunIntensity: 1.55,
    sunPos: [14, 22, 12],
    hemiSky: '#e0f2fe',
    hemiGround: '#d6c7b2',
  },
  sunset: {
    bg: '#fde6cc',
    fog: '#f5d5b8',
    ambient: 0.45,
    sunColor: '#ffb36b',
    sunIntensity: 1.45,
    sunPos: [18, 9, 14],
    hemiSky: '#fed7aa',
    hemiGround: '#9a7b5c',
  },
  evening: {
    bg: '#1e293b',
    fog: '#1e293b',
    ambient: 0.35,
    sunColor: '#93c5fd',
    sunIntensity: 0.65,
    sunPos: [-12, 16, -10],
    hemiSky: '#334155',
    hemiGround: '#475569',
  },
};

export const Viewer3D: React.FC = () => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const walkInputRef = useRef({ forward: 0, right: 0, yawDelta: 0 });

  const project = useFloorPlanStore((s) => s.project);
  const selection = useFloorPlanStore((s) => s.selection);
  const shadowsEnabled = useFloorPlanStore((s) => s.shadowsEnabled);
  const lightingMood = useFloorPlanStore((s) => s.lightingMood);
  const walkMode = useFloorPlanStore((s) => s.walkMode);
  const wallCutaway = useFloorPlanStore((s) => s.wallCutaway);
  const cameraPreset = useFloorPlanStore((s) => s.cameraPreset);
  const cameraTrigger = useFloorPlanStore((s) => s.cameraTrigger);

  const setSelection = useFloorPlanStore((s) => s.setSelection);
  const setShadowsEnabled = useFloorPlanStore((s) => s.setShadowsEnabled);
  const setLightingMood = useFloorPlanStore((s) => s.setLightingMood);
  const setWalkMode = useFloorPlanStore((s) => s.setWalkMode);
  const setWallCutaway = useFloorPlanStore((s) => s.setWallCutaway);
  const triggerCameraPreset = useFloorPlanStore((s) => s.triggerCameraPreset);
  const showToast = useFloorPlanStore((s) => s.showToast);

  const bounds = useMemo(
    () => getPlanBounds(project.walls, project.rooms),
    [project.walls, project.rooms],
  );
  const span = Math.max(bounds.width, bounds.height, 6);
  const light = LIGHTING_CONFIG[lightingMood];

  // Register 3D PNG exporter
  useEffect(() => {
    register3DExporter(() => {
      const canvas = wrapperRef.current?.querySelector('canvas');
      if (!canvas) return;
      const dataUrl = canvas.toDataURL('image/png');
      const safeName =
        project.name.replace(/[^a-zA-Z0-9\u00C0-\u1EF9-_ ]/g, '').trim() || 'nha-3d';
      downloadDataUrl(dataUrl, `${safeName}-3D.png`);
      showToast('Đã xuất ảnh phối cảnh 3D (PNG)', 'success');
    });
    return () => register3DExporter(null);
  }, [project.name, showToast]);

  return (
    <div ref={wrapperRef} className="relative h-full w-full overflow-hidden bg-slate-200 select-none">
      <Canvas
        shadows={shadowsEnabled}
        dpr={[1, 2]}
        camera={{ fov: 46, near: 0.1, far: 160, position: [10, 10, 12] }}
        gl={{ preserveDrawingBuffer: true, antialias: true }}
        onPointerMissed={() => setSelection(null)}
      >
        <color attach="background" args={[light.bg]} />
        <fog attach="fog" args={[light.fog, 28, 85]} />

        {/* Lighting setup */}
        <ambientLight intensity={light.ambient} />
        <hemisphereLight args={[light.hemiSky, light.hemiGround, 0.55]} />
        <directionalLight
          position={light.sunPos}
          intensity={light.sunIntensity}
          color={light.sunColor}
          castShadow={shadowsEnabled}
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={65}
          shadow-camera-left={-18}
          shadow-camera-right={18}
          shadow-camera-top={18}
          shadow-camera-bottom={-18}
          shadow-bias={-0.0005}
        />
        {/* Warm interior fill light in evening mood */}
        {lightingMood === 'evening' && (
          <pointLight
            position={[bounds.centerX, 2.5, bounds.centerY]}
            intensity={12}
            distance={18}
            color="#fde68a"
          />
        )}

        {/* Ground plane + subtle architectural grid */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[bounds.centerX, -0.01, bounds.centerY]}
          receiveShadow
        >
          <planeGeometry args={[120, 120]} />
          <meshStandardMaterial
            color={lightingMood === 'evening' ? '#273449' : '#d6e3cc'}
            roughness={0.95}
          />
        </mesh>
        <Grid
          position={[bounds.centerX, 0.002, bounds.centerY]}
          args={[60, 60]}
          cellSize={1}
          cellThickness={0.5}
          cellColor={lightingMood === 'evening' ? '#475569' : '#b5c4ab'}
          sectionSize={5}
          sectionThickness={1}
          sectionColor={lightingMood === 'evening' ? '#64748b' : '#94a889'}
          fadeDistance={34}
          fadeStrength={1.5}
        />

        {shadowsEnabled && (
          <ContactShadows
            position={[bounds.centerX, 0.015, bounds.centerY]}
            opacity={0.32}
            scale={span * 1.8}
            blur={2.2}
            far={3.5}
          />
        )}

        {/* Room Floors */}
        {project.rooms.map((room) => (
          <RoomFloor3D
            key={room.id}
            room={room}
            isSelected={selection?.type === 'room' && selection.id === room.id}
            onSelect={(id) => setSelection({ type: 'room', id })}
          />
        ))}

        {/* Walls with real Door & Window cutouts */}
        {project.walls.map((wall) => (
          <Wall3D
            key={wall.id}
            wall={wall}
            openings={project.openings.filter((o) => o.wallId === wall.id)}
            isSelected={selection?.type === 'wall' && selection.id === wall.id}
            wallCutaway={wallCutaway}
            onSelectWall={(id) => setSelection({ type: 'wall', id })}
            onSelectOpening={(id) => setSelection({ type: 'opening', id })}
          />
        ))}

        {/* Detailed Multi-Part 3D Furniture */}
        {project.furniture.map((item) => (
          <Furniture3D
            key={item.id}
            item={item}
            isSelected={selection?.type === 'furniture' && selection.id === item.id}
            onSelect={(id) => setSelection({ type: 'furniture', id })}
          />
        ))}

        <CameraRig
          centerX={bounds.centerX}
          centerY={bounds.centerY}
          span={span}
          preset={cameraPreset}
          trigger={cameraTrigger}
          walkMode={walkMode}
          walkInputRef={walkInputRef}
        />
      </Canvas>

      {/* Top floating 3D Camera Presets */}
      <div className="absolute top-3 left-1/2 flex max-w-[95%] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-xl border border-slate-200/80 bg-white/90 p-1 shadow-md backdrop-blur">
        <span className="hidden items-center gap-1 px-2 text-[11px] font-semibold text-slate-500 sm:flex">
          <Camera className="h-3.5 w-3.5" />
          Góc nhìn
        </span>
        {CAMERA_PRESETS.map((p) => {
          const active = !walkMode && cameraPreset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => triggerCameraPreset(p.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {p.label}
            </button>
          );
        })}
        <div className="mx-0.5 h-4 w-px bg-slate-200" />
        <button
          type="button"
          onClick={() => setWalkMode(!walkMode)}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            walkMode
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Footprints className="h-3.5 w-3.5" />
          Đi bộ
        </button>
      </div>

      {/* Bottom-left 3D Display Controls */}
      <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/90 p-1.5 shadow-md backdrop-blur">
        <button
          type="button"
          onClick={() => setShadowsEnabled(!shadowsEnabled)}
          className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
            shadowsEnabled
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Bóng đổ: {shadowsEnabled ? 'Bật' : 'Tắt'}
        </button>

        <button
          type="button"
          onClick={() => setWallCutaway(!wallCutaway)}
          title="Hạ thấp tường để dễ quan sát nội thất"
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
            wallCutaway
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Tường thấp
        </button>

        <div className="mx-0.5 h-4 w-px bg-slate-200" />

        <div className="flex items-center gap-0.5">
          {(
            [
              { id: 'day', icon: Sun, title: 'Ánh sáng ban ngày' },
              { id: 'sunset', icon: Sunset, title: 'Ánh nắng chiều ấm' },
              { id: 'evening', icon: Moon, title: 'Ánh sáng buổi tối' },
            ] as const
          ).map(({ id, icon: Icon, title }) => (
            <button
              key={id}
              type="button"
              title={title}
              onClick={() => setLightingMood(id)}
              className={`rounded-lg p-1.5 transition ${
                lightingMood === id
                  ? 'bg-amber-100 text-amber-700'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>
      </div>

      {/* Walk Mode HUD & Mobile D-Pad */}
      {walkMode && (
        <>
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 rounded-full bg-emerald-700/90 px-4 py-1.5 text-xs font-medium text-white shadow-lg backdrop-blur">
            Chế độ đi bộ: dùng phím WASD / Mũi tên để di chuyển • Kéo chuột để xoay góc nhìn
          </div>
          <div className="absolute right-3 bottom-3 grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-white/90 p-1.5 shadow-md backdrop-blur">
            <div />
            <button
              type="button"
              onPointerDown={() => {
                walkInputRef.current.forward = 1;
              }}
              onPointerUp={() => {
                walkInputRef.current.forward = 0;
              }}
              onPointerLeave={() => {
                walkInputRef.current.forward = 0;
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700 active:bg-indigo-600 active:text-white"
              title="Tiến lên"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => {
                walkInputRef.current.right = -1;
              }}
              onPointerUp={() => {
                walkInputRef.current.right = 0;
              }}
              onPointerLeave={() => {
                walkInputRef.current.right = 0;
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700 active:bg-indigo-600 active:text-white"
              title="Sang trái"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => {
                walkInputRef.current.forward = -1;
              }}
              onPointerUp={() => {
                walkInputRef.current.forward = 0;
              }}
              onPointerLeave={() => {
                walkInputRef.current.forward = 0;
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700 active:bg-indigo-600 active:text-white"
              title="Lùi lại"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => {
                walkInputRef.current.right = 1;
              }}
              onPointerUp={() => {
                walkInputRef.current.right = 0;
              }}
              onPointerLeave={() => {
                walkInputRef.current.right = 0;
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700 active:bg-indigo-600 active:text-white"
              title="Sang phải"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </>
      )}
    </div>
  );
};
