import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, Sky } from '@react-three/drei';
import * as THREE from 'three';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  Eye,
  Footprints,
  Home,
  Layers,
  Moon,
  Sun,
  Sunset,
} from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import type { CameraPreset, LightingMood } from '../../types/floorplan';
import {
  downloadDataUrl,
  register3DExporter,
  registerPreviewCapturer,
} from '../../utils/exportRegistry';
import { getPlanBounds } from '../../utils/geometry';
import { CameraRig } from './CameraRig';
import { Exterior3D } from './Exterior3D';
import { Furniture3D } from './Furniture3D';
import { RoomFloor3D } from './RoomFloor3D';
import { Wall3D } from './Wall3D';

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string }> = [
  { id: 'overview', label: 'Toàn cảnh' },
  { id: 'isometric', label: 'Góc chéo' },
  { id: 'front', label: 'Mặt tiền' },
  { id: 'top', label: 'Trên xuống' },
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
    skySunPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    envIntensity: number;
  }
> = {
  day: {
    bg: '#cfe3f5',
    fog: '#dde9f4',
    ambient: 0.42,
    sunColor: '#fff9ed',
    sunIntensity: 1.85,
    sunPos: [18, 26, 16],
    skySunPos: [40, 32, 24],
    hemiSky: '#d9ecff',
    hemiGround: '#bfb6a6',
    envIntensity: 0.65,
  },
  sunset: {
    bg: '#f2ccb0',
    fog: '#edd0b9',
    ambient: 0.36,
    sunColor: '#ffae66',
    sunIntensity: 1.65,
    sunPos: [24, 10, 14],
    skySunPos: [60, 6, 20],
    hemiSky: '#fcd9b6',
    hemiGround: '#8f7763',
    envIntensity: 0.55,
  },
  evening: {
    bg: '#162032',
    fog: '#1b273d',
    ambient: 0.28,
    sunColor: '#9ab8e0',
    sunIntensity: 0.55,
    sunPos: [-14, 18, -12],
    skySunPos: [-40, -5, -30],
    hemiSky: '#283852',
    hemiGround: '#3d4654',
    envIntensity: 0.32,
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
  const transparentWalls = useFloorPlanStore((s) => s.transparentWalls);
  const wallOpacity = useFloorPlanStore((s) => s.wallOpacity);
  const showRoof = useFloorPlanStore((s) => s.showRoof);
  const cameraPreset = useFloorPlanStore((s) => s.cameraPreset);
  const cameraTrigger = useFloorPlanStore((s) => s.cameraTrigger);

  const setSelection = useFloorPlanStore((s) => s.setSelection);
  const setShadowsEnabled = useFloorPlanStore((s) => s.setShadowsEnabled);
  const setLightingMood = useFloorPlanStore((s) => s.setLightingMood);
  const setWalkMode = useFloorPlanStore((s) => s.setWalkMode);
  const setWallCutaway = useFloorPlanStore((s) => s.setWallCutaway);
  const setTransparentWalls = useFloorPlanStore((s) => s.setTransparentWalls);
  const setWallOpacity = useFloorPlanStore((s) => s.setWallOpacity);
  const setShowRoof = useFloorPlanStore((s) => s.setShowRoof);
  const triggerCameraPreset = useFloorPlanStore((s) => s.triggerCameraPreset);
  const showToast = useFloorPlanStore((s) => s.showToast);

  const bounds = useMemo(
    () => getPlanBounds(project.walls, project.rooms),
    [project.walls, project.rooms],
  );
  const span = Math.max(
    bounds.width,
    bounds.height,
    project.specs.landWidth * 0.9,
    project.specs.landDepth * 0.7,
    8,
  );
  const light = LIGHTING_CONFIG[lightingMood];

  // Register 3D PNG exporter & project thumbnail capturer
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

    registerPreviewCapturer(() => {
      const canvas = wrapperRef.current?.querySelector('canvas');
      if (!canvas) return null;
      const off = document.createElement('canvas');
      off.width = 480;
      off.height = 300;
      const ctx = off.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(canvas, 0, 0, off.width, off.height);
      return off.toDataURL('image/jpeg', 0.72);
    });

    return () => {
      register3DExporter(null);
      registerPreviewCapturer(null);
    };
  }, [project.name, showToast]);

  return (
    <div ref={wrapperRef} className="relative h-full w-full overflow-hidden bg-slate-200 select-none">
      <Canvas
        shadows={shadowsEnabled ? 'percentage' : false}
        dpr={[1, 2]}
        camera={{ fov: 42, near: 0.1, far: 220, position: [14, 11, 16] }}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onPointerMissed={() => setSelection(null)}
      >
        <color attach="background" args={[light.bg]} />
        <fog attach="fog" args={[light.fog, 36, 120]} />

        {/* Physical Atmospheric Sky for Day / Sunset */}
        {lightingMood !== 'evening' && (
          <Sky
            distance={450000}
            sunPosition={light.skySunPos}
            turbidity={lightingMood === 'sunset' ? 8 : 3.5}
            rayleigh={lightingMood === 'sunset' ? 2.4 : 0.85}
            mieCoefficient={0.005}
            mieDirectionalG={0.82}
          />
        )}

        {/* Offline Architectural Studio Environment Reflections (no external HDR CDN needed) */}
        <Environment resolution={256} frames={1} environmentIntensity={light.envIntensity}>
          <Lightformer
            form="rect"
            intensity={lightingMood === 'evening' ? 0.6 : 1.8}
            color={light.hemiSky}
            scale={[40, 40, 1]}
            position={[0, 18, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Lightformer
            form="circle"
            intensity={lightingMood === 'evening' ? 0.5 : 3.2}
            color={light.sunColor}
            scale={10}
            position={light.sunPos}
          />
          <Lightformer
            form="rect"
            intensity={0.7}
            color={light.hemiGround}
            scale={[50, 50, 1]}
            position={[0, -6, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          />
        </Environment>

        {/* Architectural Lighting */}
        <ambientLight intensity={light.ambient} />
        <hemisphereLight args={[light.hemiSky, light.hemiGround, 0.5]} />
        <directionalLight
          position={light.sunPos}
          intensity={light.sunIntensity}
          color={light.sunColor}
          castShadow={shadowsEnabled}
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={85}
          shadow-camera-left={-24}
          shadow-camera-right={24}
          shadow-camera-top={24}
          shadow-camera-bottom={-24}
          shadow-bias={-0.0004}
          shadow-radius={3.5}
        />

        {/* Warm interior architectural lighting */}
        <pointLight
          position={[bounds.centerX, 2.55, bounds.centerY]}
          intensity={lightingMood === 'evening' ? 14 : 2.2}
          distance={20}
          color="#ffedd5"
        />

        {/* Surrounding neighborhood ground plane */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[bounds.centerX, -0.02, bounds.centerY]}
          receiveShadow
        >
          <planeGeometry args={[180, 180]} />
          <meshStandardMaterial
            color={lightingMood === 'evening' ? '#1e293b' : '#b7c2b0'}
            roughness={0.96}
          />
        </mesh>

        {shadowsEnabled && (
          <ContactShadows
            position={[bounds.centerX, 0.016, bounds.centerY]}
            opacity={0.35}
            scale={span * 2.2}
            blur={2.4}
            far={4.5}
          />
        )}

        {/* Architectural Exterior: Yard, Driveway, Multi-story Facade, 6 Roofs, Fence & 6 Gates */}
        <Exterior3D
          specs={project.specs}
          bounds={bounds}
          showRoof={showRoof}
          wallCutaway={wallCutaway}
          transparentWalls={transparentWalls}
          wallOpacity={wallOpacity}
          lightingMood={lightingMood}
        />

        {/* Room Floors */}
        {project.rooms.map((room) => (
          <RoomFloor3D
            key={room.id}
            room={room}
            isSelected={selection?.type === 'room' && selection.id === room.id}
            onSelect={(id) => setSelection({ type: 'room', id })}
          />
        ))}

        {/* Ground-floor Editable Walls with real Door & Window Cutouts + Transparent Mode */}
        {project.walls.map((wall) => (
          <Wall3D
            key={wall.id}
            wall={wall}
            openings={project.openings.filter((o) => o.wallId === wall.id)}
            isSelected={selection?.type === 'wall' && selection.id === wall.id}
            wallCutaway={wallCutaway}
            transparentWalls={transparentWalls}
            wallOpacity={wallOpacity}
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
      <div className="absolute top-3 left-1/2 flex max-w-[96%] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-xl border border-slate-200/80 bg-white/92 p-1 shadow-md backdrop-blur">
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
              className={`rounded-lg px-2 py-1 text-[11px] font-medium transition sm:px-2.5 sm:text-xs ${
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
          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition sm:px-2.5 sm:text-xs ${
            walkMode
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Footprints className="h-3.5 w-3.5" />
          Đi bộ
        </button>
      </div>

      {/* Bottom-left 3D Controls: Transparent Walls + Opacity Slider + Roof + Cutaway + Lighting */}
      <div className="absolute bottom-3 left-3 flex max-w-[94%] flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/94 p-1.5 shadow-md backdrop-blur">
        <button
          type="button"
          onClick={() => setTransparentWalls(!transparentWalls)}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            transparentWalls
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          Tường trong suốt
        </button>

        {transparentWalls && (
          <div className="flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2 py-1">
            <input
              type="range"
              aria-label="Độ đục tường trong suốt"
              min={0}
              max={100}
              step={5}
              value={wallOpacity}
              onChange={(e) => setWallOpacity(Number(e.target.value))}
              className="h-1.5 w-20 accent-indigo-600"
            />
            <span className="min-w-[30px] text-[11px] font-bold text-indigo-700">
              {wallOpacity}%
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowRoof(!showRoof)}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
            showRoof
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Home className="h-3.5 w-3.5" />
          Mái: {showRoof ? 'Hiện' : 'Ẩn'}
        </button>

        <button
          type="button"
          onClick={() => setWallCutaway(!wallCutaway)}
          title="Cắt thấp tường tầng 1 để xem nhanh nội thất"
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
            wallCutaway
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Cắt tầng
        </button>

        <button
          type="button"
          onClick={() => setShadowsEnabled(!shadowsEnabled)}
          className={`hidden rounded-lg px-2.5 py-1 text-xs font-medium transition sm:inline-flex ${
            shadowsEnabled
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Bóng đổ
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
            Đi bộ tham quan: phím WASD / Mũi tên để di chuyển • Kéo chuột để xoay góc nhìn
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
