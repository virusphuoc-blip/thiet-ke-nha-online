import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment } from '@react-three/drei';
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
  Video,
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
    hdriFile: string;
    bg: string;
    fog: string;
    ambient: number;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    envIntensity: number;
  }
> = {
  day: {
    hdriFile: '/assets/hdri/day.hdr',
    bg: '#87c5f5',
    fog: '#cfe5f7',
    ambient: 0.1,
    sunColor: '#fff5e0',
    sunIntensity: 3.4,
    sunPos: [18, 22, 16],
    hemiSky: '#b9dcff',
    hemiGround: '#8b8170',
    envIntensity: 0.65,
  },
  sunset: {
    hdriFile: '/assets/hdri/sunset.hdr',
    bg: '#e8b996',
    fog: '#e5bea0',
    ambient: 0.22,
    sunColor: '#ff9d52',
    sunIntensity: 2.1,
    sunPos: [26, 9, 14],
    hemiSky: '#f8c89c',
    hemiGround: '#7a6250',
    envIntensity: 0.85,
  },
  evening: {
    hdriFile: '/assets/hdri/night.hdr',
    bg: '#0e1726',
    fog: '#131f33',
    ambient: 0.16,
    sunColor: '#8eb2e0',
    sunIntensity: 0.45,
    sunPos: [-16, 20, -14],
    hemiSky: '#1e2f4d',
    hemiGround: '#242b38',
    envIntensity: 0.42,
  },
};

export const Viewer3D: React.FC = () => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const walkInputRef = useRef({ forward: 0, right: 0, yawDelta: 0 });
  const recorderRef = useRef<MediaRecorder | null>(null);

  const [flyThrough, setFlyThrough] = useState(false);
  const [recording, setRecording] = useState(false);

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
        project.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/gi, '-')
          .replace(/^-|-$/g, '') || 'phoi-canh-3d';
      downloadDataUrl(dataUrl, `${safeName}-3d.png`);
      showToast('Đã xuất ảnh phối cảnh 3D PNG', 'success');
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
      return off.toDataURL('image/jpeg', 0.75);
    });

    return () => {
      register3DExporter(null);
      registerPreviewCapturer(null);
    };
  }, [project.name, showToast]);

  // Toggle cinematic 360° Fly-Through + browser WebM video recording
  const toggleFlyThroughVideo = () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      setFlyThrough(false);
      return;
    }

    const canvas = wrapperRef.current?.querySelector('canvas');
    if (!canvas) return;

    setWalkMode(false);
    setFlyThrough(true);

    if (typeof MediaRecorder !== 'undefined' && typeof canvas.captureStream === 'function') {
      try {
        const stream = canvas.captureStream(30);
        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm';
        const recorder = new MediaRecorder(stream, { mimeType: mime });
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: mime });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `fly-through-${Date.now()}.webm`;
          a.click();
          URL.revokeObjectURL(url);
          showToast('Đã tải xuống video quay quanh nhà (.webm)', 'success');
        };
        recorder.start();
        recorderRef.current = recorder;
        setRecording(true);
        showToast('Đang quay video 360° quanh nhà — bấm lại để dừng & tải về', 'info');
      } catch {
        setRecording(false);
        showToast('Đang bật chế độ bay quanh nhà 360°', 'info');
      }
    } else {
      showToast('Đang bật chế độ bay quanh nhà 360°', 'info');
    }
  };

  return (
    <div ref={wrapperRef} className="relative h-full w-full overflow-hidden bg-slate-200">
      <Canvas
        shadows={shadowsEnabled ? 'soft' : false}
        dpr={[1, 2]}
        camera={{ fov: 40, near: 0.1, far: 260, position: [14, 10, 18] }}
        gl={{
          preserveDrawingBuffer: true,
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: lightingMood === 'evening' ? 0.95 : 1.06,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onPointerMissed={() => setSelection(null)}
      >
        <color attach="background" args={[light.bg]} />
        <fog attach="fog" args={[light.fog, 55, 165]} />

        {/* Real Poly Haven CC0 HDRI Sky & Specular Environment */}
        <Suspense fallback={null}>
          <Environment
            files={light.hdriFile}
            background
            backgroundRotation={[0, 1.35, 0]}
            environmentIntensity={light.envIntensity}
          />
        </Suspense>

        {/* Physical Sun & Sky Lighting */}
        <ambientLight intensity={light.ambient} />
        <hemisphereLight args={[light.hemiSky, light.hemiGround, lightingMood === 'day' ? 0.32 : 0.45]} />
        <directionalLight
          position={[
            bounds.centerX + light.sunPos[0],
            light.sunPos[1],
            bounds.centerY + light.sunPos[2],
          ]}
          intensity={light.sunIntensity}
          color={light.sunColor}
          castShadow={shadowsEnabled}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-near={1}
          shadow-camera-far={90}
          shadow-camera-left={-22}
          shadow-camera-right={22}
          shadow-camera-top={22}
          shadow-camera-bottom={-22}
          shadow-bias={-0.0004}
          shadow-normalBias={0.025}
        />

        {/* Warm interior ceiling lights in Evening mode so rooms & windows glow realistically */}
        {lightingMood === 'evening' && (
          <>
            <pointLight
              position={[bounds.centerX, 2.55, bounds.centerY]}
              color="#ffd28a"
              intensity={4.5}
              distance={14}
              decay={2}
            />
            <pointLight
              position={[bounds.centerX - bounds.width * 0.28, 2.45, bounds.centerY + bounds.height * 0.22]}
              color="#ffc978"
              intensity={3.2}
              distance={10}
              decay={2}
            />
          </>
        )}

        {/* Contact Ambient Occlusion Shadows */}
        {shadowsEnabled && (
          <ContactShadows
            position={[bounds.centerX, 0.012, bounds.centerY]}
            opacity={lightingMood === 'evening' ? 0.55 : 0.42}
            scale={span * 2.4}
            blur={1.85}
            far={7}
            resolution={512}
            color="#0f172a"
          />
        )}

        {/* Architectural Exterior: Neighborhood, Street, Lawn, Roofs, Upper Floors, Pool, Garage, Fence & Gate */}
        <Exterior3D
          specs={project.specs}
          bounds={bounds}
          showRoof={showRoof}
          wallCutaway={wallCutaway}
          transparentWalls={transparentWalls}
          wallOpacity={wallOpacity}
          lightingMood={lightingMood}
        />

        {/* Interior Room Floors with Real Poly Haven PBR Textures */}
        {project.rooms.map((room) => (
          <RoomFloor3D
            key={room.id}
            room={room}
            isSelected={selection?.type === 'room' && selection.id === room.id}
            onSelect={(id) => setSelection({ type: 'room', id })}
          />
        ))}

        {/* Architectural Ground-Floor Walls with Real Openings, Curtains & Plaster PBR */}
        {project.walls.map((wall) => (
          <Wall3D
            key={wall.id}
            wall={wall}
            openings={project.openings.filter((o) => o.wallId === wall.id)}
            isSelected={selection?.type === 'wall' && selection.id === wall.id}
            selectedOpeningId={selection?.type === 'opening' ? selection.id : null}
            wallCutaway={wallCutaway}
            transparentWalls={transparentWalls}
            wallOpacity={wallOpacity}
            lightingMood={lightingMood}
            onSelectWall={(id) => setSelection({ type: 'wall', id })}
            onSelectOpening={(id) => setSelection({ type: 'opening', id })}
          />
        ))}

        {/* Real CC0 glTF Furniture, Appliances, Plants, Stairs & 1:1 Scale Cars */}
        {project.furniture.map((item) => (
          <Furniture3D
            key={item.id}
            item={item}
            isSelected={selection?.type === 'furniture' && selection.id === item.id}
            lightingMood={lightingMood}
            onSelect={(id) => setSelection({ type: 'furniture', id })}
          />
        ))}

        {/* Camera Controls / Walk Mode / 360° Fly-Through */}
        <CameraRig
          centerX={bounds.centerX}
          centerY={bounds.centerY}
          span={span}
          preset={cameraPreset}
          trigger={cameraTrigger}
          walkMode={walkMode}
          flyThrough={flyThrough}
          walkInputRef={walkInputRef}
        />
      </Canvas>

      {/* Top Camera Preset Bar */}
      <div className="pointer-events-auto absolute top-3 left-1/2 z-10 flex max-w-[96%] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-2xl border border-white/60 bg-white/92 px-2 py-1.5 shadow-lg backdrop-blur-md">
        <span className="hidden items-center gap-1 px-1.5 text-[11px] font-semibold text-slate-500 sm:flex">
          <Camera className="h-3.5 w-3.5" /> Góc nhìn
        </span>
        {CAMERA_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setFlyThrough(false);
              triggerCameraPreset(p.id);
            }}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              !walkMode && !flyThrough && cameraPreset === p.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            {p.label}
          </button>
        ))}

        <div className="mx-0.5 h-4 w-px bg-slate-200" />

        <button
          type="button"
          onClick={() => {
            setFlyThrough(false);
            setWalkMode(!walkMode);
          }}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            walkMode ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Footprints className="h-3.5 w-3.5" /> Đi bộ
        </button>

        <button
          type="button"
          onClick={toggleFlyThroughVideo}
          title="Quay video bay vòng 360° quanh nhà và tải về .webm"
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            recording || flyThrough
              ? 'animate-pulse bg-rose-600 text-white shadow-xs'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Video className="h-3.5 w-3.5" />
          <span>{recording ? 'Dừng quay' : 'Quay 360°'}</span>
        </button>
      </div>

      {/* Bottom Visualization Controls */}
      <div className="pointer-events-auto absolute bottom-3 left-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1.5 rounded-2xl border border-white/60 bg-white/92 px-2.5 py-1.5 shadow-lg backdrop-blur-md">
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
          <span>Tường trong suốt</span>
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
              className="h-1.5 w-20 cursor-pointer accent-indigo-600"
            />
            <span className="w-8 text-right text-[11px] font-bold text-indigo-700">
              {wallOpacity}%
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowRoof(!showRoof)}
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            showRoof ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Home className="h-3.5 w-3.5" />
          <span>{showRoof ? 'Mái: Hiện' : 'Mái: Ẩn'}</span>
        </button>

        <button
          type="button"
          onClick={() => setWallCutaway(!wallCutaway)}
          title="Cắt thấp tường tầng 1 để xem nhanh nội thất"
          className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            wallCutaway
              ? 'bg-amber-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>Cắt tầng</span>
        </button>

        <button
          type="button"
          onClick={() => setShadowsEnabled(!shadowsEnabled)}
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            shadowsEnabled
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Bóng đổ
        </button>

        <div className="h-4 w-px bg-slate-200" />

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            title="Ánh sáng ban ngày (HDRI mây trời)"
            onClick={() => setLightingMood('day')}
            className={`rounded-lg p-1.5 transition ${
              lightingMood === 'day'
                ? 'bg-amber-100 text-amber-700'
                : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Hoàng hôn (HDRI chiều ấm)"
            onClick={() => setLightingMood('sunset')}
            className={`rounded-lg p-1.5 transition ${
              lightingMood === 'sunset'
                ? 'bg-orange-100 text-orange-700'
                : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <Sunset className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Ban đêm (Bật đèn nhà, đèn cổng & sân vườn)"
            onClick={() => setLightingMood('evening')}
            className={`rounded-lg p-1.5 transition ${
              lightingMood === 'evening'
                ? 'bg-indigo-100 text-indigo-700'
                : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Walk Mode Controls */}
      {walkMode && (
        <div className="pointer-events-auto absolute right-3 bottom-16 z-10 flex flex-col items-center gap-1 rounded-2xl border border-white/70 bg-white/90 p-2 shadow-lg backdrop-blur-md">
          <div className="text-[10px] font-semibold text-slate-500">WASD / Kéo chuột để nhìn</div>
          <button
            type="button"
            onPointerDown={() => (walkInputRef.current.forward = 1)}
            onPointerUp={() => (walkInputRef.current.forward = 0)}
            onPointerLeave={() => (walkInputRef.current.forward = 0)}
            className="rounded-lg bg-slate-100 p-2 hover:bg-indigo-100 active:bg-indigo-200"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <div className="flex gap-1">
            <button
              type="button"
              onPointerDown={() => (walkInputRef.current.right = -1)}
              onPointerUp={() => (walkInputRef.current.right = 0)}
              onPointerLeave={() => (walkInputRef.current.right = 0)}
              className="rounded-lg bg-slate-100 p-2 hover:bg-indigo-100 active:bg-indigo-200"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => (walkInputRef.current.forward = -1)}
              onPointerUp={() => (walkInputRef.current.forward = 0)}
              onPointerLeave={() => (walkInputRef.current.forward = 0)}
              className="rounded-lg bg-slate-100 p-2 hover:bg-indigo-100 active:bg-indigo-200"
            >
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => (walkInputRef.current.right = 1)}
              onPointerUp={() => (walkInputRef.current.right = 0)}
              onPointerLeave={() => (walkInputRef.current.right = 0)}
              className="rounded-lg bg-slate-100 p-2 hover:bg-indigo-100 active:bg-indigo-200"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
