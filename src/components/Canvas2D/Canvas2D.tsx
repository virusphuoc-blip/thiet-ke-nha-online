import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import { FLOOR_MATERIALS } from '../../constants/app';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import type { FurnitureItem, Opening, Point2D, ProjectData, Wall } from '../../types/floorplan';
import { downloadDataUrl, register2DExporter } from '../../utils/exportRegistry';
import {
  distance,
  formatArea,
  formatMeters,
  getPlanBounds,
  pointInPolygon,
  polygonArea,
  polygonCentroid,
  projectPointOnSegment,
  snapPoint,
  wallAngle,
  wallLength,
} from '../../utils/geometry';
import { drawFurniture2D } from './drawFurniture2D';

type DragMode =
  | { kind: 'pan'; startScreen: Point2D; startOffset: Point2D }
  | { kind: 'wall'; startWorld: Point2D; currentWorld: Point2D }
  | { kind: 'room'; startWorld: Point2D; currentWorld: Point2D }
  | { kind: 'measure'; startWorld: Point2D; currentWorld: Point2D }
  | {
      kind: 'move-furniture';
      id: string;
      offsetWorld: Point2D;
      snapshot: ProjectData;
    }
  | {
      kind: 'rotate-furniture';
      id: string;
      snapshot: ProjectData;
    }
  | {
      kind: 'resize-furniture';
      id: string;
      snapshot: ProjectData;
    };

export const Canvas2D: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const project = useFloorPlanStore((s) => s.project);
  const activeTool = useFloorPlanStore((s) => s.activeTool);
  const selection = useFloorPlanStore((s) => s.selection);
  const measurement = useFloorPlanStore((s) => s.measurement);
  const showGrid = useFloorPlanStore((s) => s.showGrid);
  const snapEnabled = useFloorPlanStore((s) => s.snapEnabled);
  const gridStep = useFloorPlanStore((s) => s.gridStep);
  const showDimensions = useFloorPlanStore((s) => s.showDimensions);
  const pendingDropFurnitureType = useFloorPlanStore((s) => s.pendingDropFurnitureType);

  const setSelection = useFloorPlanStore((s) => s.setSelection);
  const setMeasurement = useFloorPlanStore((s) => s.setMeasurement);
  const addWall = useFloorPlanStore((s) => s.addWall);
  const addRoomRect = useFloorPlanStore((s) => s.addRoomRect);
  const addOpening = useFloorPlanStore((s) => s.addOpening);
  const addFurniture = useFloorPlanStore((s) => s.addFurniture);
  const updateFurniture = useFloorPlanStore((s) => s.updateFurniture);
  const commitSnapshot = useFloorPlanStore((s) => s.commitSnapshot);
  const setPendingDropFurnitureType = useFloorPlanStore((s) => s.setPendingDropFurnitureType);
  const showToast = useFloorPlanStore((s) => s.showToast);

  // Camera transform: screen = world * scale + offset
  const [scale, setScale] = useState(56);
  const [offset, setOffset] = useState<Point2D>({ x: 420, y: 310 });
  const [size, setSize] = useState({ width: 800, height: 600 });
  const [dragMode, setDragMode] = useState<DragMode | null>(null);
  const [hoverWorld, setHoverWorld] = useState<Point2D | null>(null);
  const [hoverOpeningPreview, setHoverOpeningPreview] = useState<{
    wall: Wall;
    t: number;
  } | null>(null);
  const [spacePressed, setSpacePressed] = useState(false);

  const hasAutoFittedRef = useRef(false);

  const fitToView = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 600;
    const bounds = getPlanBounds(project.walls, project.rooms);
    const pad = 110;
    const nextScale = Math.max(
      24,
      Math.min(110, Math.min((w - pad * 2) / bounds.width, (h - pad * 2) / bounds.height)),
    );
    setScale(nextScale);
    setOffset({
      x: w / 2 - bounds.centerX * nextScale,
      y: h / 2 - bounds.centerY * nextScale,
    });
  }, [project.walls, project.rooms]);

  // Resize observer
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setSize({ width, height });
          if (!hasAutoFittedRef.current) {
            hasAutoFittedRef.current = true;
            const bounds = getPlanBounds(
              useFloorPlanStore.getState().project.walls,
              useFloorPlanStore.getState().project.rooms,
            );
            const pad = 100;
            const nextScale = Math.max(
              24,
              Math.min(
                100,
                Math.min((width - pad * 2) / bounds.width, (height - pad * 2) / bounds.height),
              ),
            );
            setScale(nextScale);
            setOffset({
              x: width / 2 - bounds.centerX * nextScale,
              y: height / 2 - bounds.centerY * nextScale,
            });
          }
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Spacebar pan shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT') {
        setSpacePressed(true);
      }
      if (e.key === 'Escape') {
        setDragMode(null);
        setMeasurement(null);
        setPendingDropFurnitureType(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [setMeasurement, setPendingDropFurnitureType]);

  // Register 2D PNG export
  useEffect(() => {
    register2DExporter(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dataUrl = canvas.toDataURL('image/png');
      const safeName =
        project.name.replace(/[^a-zA-Z0-9\u00C0-\u1EF9-_ ]/g, '').trim() || 'mat-bang-2d';
      downloadDataUrl(dataUrl, `${safeName}-2D.png`);
      showToast('Đã xuất ảnh mặt bằng 2D (PNG)', 'success');
    });
    return () => register2DExporter(null);
  }, [project.name, showToast]);

  const screenToWorld = useCallback(
    (sx: number, sy: number): Point2D => ({
      x: (sx - offset.x) / scale,
      y: (sy - offset.y) / scale,
    }),
    [offset, scale],
  );

  const getSnappedWorld = useCallback(
    (raw: Point2D, snapEndpoints = true): Point2D => {
      // Snap to existing wall endpoints first
      if (snapEndpoints) {
        const snapRadius = 14 / scale;
        for (const w of project.walls) {
          if (distance(raw, w.start) < snapRadius) return { ...w.start };
          if (distance(raw, w.end) < snapRadius) return { ...w.end };
        }
      }
      if (snapEnabled) {
        return snapPoint(raw, gridStep);
      }
      return { x: Number(raw.x.toFixed(2)), y: Number(raw.y.toFixed(2)) };
    },
    [project.walls, scale, snapEnabled, gridStep],
  );

  // Hit-testing helpers
  const findWallNear = useCallback(
    (world: Point2D, thresholdPx = 14): { wall: Wall; t: number; dist: number } | null => {
      let best: { wall: Wall; t: number; dist: number } | null = null;
      const maxDist = thresholdPx / scale;
      for (const wall of project.walls) {
        const proj = projectPointOnSegment(world, wall.start, wall.end);
        const eff = Math.max(maxDist, wall.thickness / 2 + 4 / scale);
        if (proj.dist <= eff && (!best || proj.dist < best.dist)) {
          best = { wall, t: proj.t, dist: proj.dist };
        }
      }
      return best;
    },
    [project.walls, scale],
  );

  const findOpeningNear = useCallback(
    (world: Point2D): Opening | null => {
      for (const op of project.openings) {
        const wall = project.walls.find((w) => w.id === op.wallId);
        if (!wall) continue;
        const cx = wall.start.x + (wall.end.x - wall.start.x) * op.position;
        const cy = wall.start.y + (wall.end.y - wall.start.y) * op.position;
        if (distance(world, { x: cx, y: cy }) <= Math.max(op.width * 0.55, 16 / scale)) {
          return op;
        }
      }
      return null;
    },
    [project.openings, project.walls, scale],
  );

  const hitFurniture = useCallback(
    (
      world: Point2D,
    ):
      | { item: FurnitureItem; handle: 'body' | 'rotate' | 'resize' }
      | null => {
      // Check selected item handles first
      if (selection?.type === 'furniture') {
        const selItem = project.furniture.find((f) => f.id === selection.id);
        if (selItem) {
          const rad = (-selItem.rotation * Math.PI) / 180;
          const dx = (world.x - selItem.x) * scale;
          const dy = (world.y - selItem.y) * scale;
          const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
          const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
          const hw = (selItem.width * scale) / 2;
          const hd = (selItem.depth * scale) / 2;

          // Rotate handle at (0, -hd - 22)
          if (Math.hypot(lx - 0, ly - (-hd - 22)) <= 11) {
            return { item: selItem, handle: 'rotate' };
          }
          // Resize handle at (hw + 4, hd + 4)
          if (Math.hypot(lx - (hw + 4), ly - (hd + 4)) <= 12) {
            return { item: selItem, handle: 'resize' };
          }
        }
      }

      // Check furniture bodies in reverse draw order (rugs last so sofas on top win)
      const sorted = [...project.furniture].sort((a, b) =>
        a.type === 'rug' ? -1 : b.type === 'rug' ? 1 : 0,
      );
      for (let i = sorted.length - 1; i >= 0; i--) {
        const item = sorted[i];
        const rad = (-item.rotation * Math.PI) / 180;
        const dx = world.x - item.x;
        const dy = world.y - item.y;
        const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
        const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
        if (Math.abs(lx) <= item.width / 2 && Math.abs(ly) <= item.depth / 2) {
          return { item, handle: 'body' };
        }
      }
      return null;
    },
    [project.furniture, scale, selection],
  );

  // Mouse handlers
  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>): Point2D => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const screen = getPointerPos(e);
    const rawWorld = screenToWorld(screen.x, screen.y);
    canvasRef.current?.setPointerCapture(e.pointerId);

    // Middle mouse or Pan tool or Spacebar
    if (e.button === 1 || activeTool === 'pan' || spacePressed) {
      setDragMode({ kind: 'pan', startScreen: screen, startOffset: { ...offset } });
      return;
    }

    if (e.button !== 0) return;

    // Pending click-to-place furniture
    if (pendingDropFurnitureType) {
      const snapped = getSnappedWorld(rawWorld, false);
      addFurniture(pendingDropFurnitureType, snapped.x, snapped.y);
      setPendingDropFurnitureType(null);
      return;
    }

    if (activeTool === 'wall') {
      const snapped = getSnappedWorld(rawWorld, true);
      setDragMode({ kind: 'wall', startWorld: snapped, currentWorld: snapped });
      return;
    }

    if (activeTool === 'room') {
      const snapped = getSnappedWorld(rawWorld, true);
      setDragMode({ kind: 'room', startWorld: snapped, currentWorld: snapped });
      return;
    }

    if (activeTool === 'measure') {
      const snapped = getSnappedWorld(rawWorld, true);
      setDragMode({ kind: 'measure', startWorld: snapped, currentWorld: snapped });
      setMeasurement({ start: snapped, end: snapped });
      return;
    }

    if (activeTool === 'door' || activeTool === 'window') {
      const hit = findWallNear(rawWorld, 20);
      if (hit) {
        addOpening(
          hit.wall.id,
          activeTool === 'door' ? 'door-single' : 'window-standard',
          hit.t,
        );
      } else {
        showToast('Hãy nhấp vào một bức tường để đặt cửa / cửa sổ', 'info');
      }
      return;
    }

    // Select tool
    const furnHit = hitFurniture(rawWorld);
    if (furnHit) {
      setSelection({ type: 'furniture', id: furnHit.item.id });
      const snapshot = JSON.parse(JSON.stringify(project)) as ProjectData;
      if (furnHit.handle === 'rotate') {
        setDragMode({ kind: 'rotate-furniture', id: furnHit.item.id, snapshot });
      } else if (furnHit.handle === 'resize') {
        setDragMode({ kind: 'resize-furniture', id: furnHit.item.id, snapshot });
      } else {
        setDragMode({
          kind: 'move-furniture',
          id: furnHit.item.id,
          offsetWorld: { x: rawWorld.x - furnHit.item.x, y: rawWorld.y - furnHit.item.y },
          snapshot,
        });
      }
      return;
    }

    const opHit = findOpeningNear(rawWorld);
    if (opHit) {
      setSelection({ type: 'opening', id: opHit.id });
      return;
    }

    const wallHit = findWallNear(rawWorld, 12);
    if (wallHit) {
      setSelection({ type: 'wall', id: wallHit.wall.id });
      return;
    }

    // Check rooms
    for (let i = project.rooms.length - 1; i >= 0; i--) {
      if (pointInPolygon(rawWorld, project.rooms[i].points)) {
        setSelection({ type: 'room', id: project.rooms[i].id });
        return;
      }
    }

    // Empty space -> deselect & allow quick pan on drag
    setSelection(null);
    setDragMode({ kind: 'pan', startScreen: screen, startOffset: { ...offset } });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const screen = getPointerPos(e);
    const rawWorld = screenToWorld(screen.x, screen.y);
    setHoverWorld(rawWorld);

    if (activeTool === 'door' || activeTool === 'window') {
      const hit = findWallNear(rawWorld, 20);
      setHoverOpeningPreview(hit ? { wall: hit.wall, t: hit.t } : null);
    } else if (hoverOpeningPreview) {
      setHoverOpeningPreview(null);
    }

    if (!dragMode) return;

    if (dragMode.kind === 'pan') {
      setOffset({
        x: dragMode.startOffset.x + (screen.x - dragMode.startScreen.x),
        y: dragMode.startOffset.y + (screen.y - dragMode.startScreen.y),
      });
      return;
    }

    if (dragMode.kind === 'wall') {
      let target = getSnappedWorld(rawWorld, true);
      // Soft orthogonal lock if close to horizontal/vertical
      const dx = Math.abs(target.x - dragMode.startWorld.x);
      const dy = Math.abs(target.y - dragMode.startWorld.y);
      if (dy < 0.15 && dx > 0.3) target = { x: target.x, y: dragMode.startWorld.y };
      else if (dx < 0.15 && dy > 0.3) target = { x: dragMode.startWorld.x, y: target.y };
      setDragMode({ ...dragMode, currentWorld: target });
      return;
    }

    if (dragMode.kind === 'room') {
      const target = getSnappedWorld(rawWorld, true);
      setDragMode({ ...dragMode, currentWorld: target });
      return;
    }

    if (dragMode.kind === 'measure') {
      const target = getSnappedWorld(rawWorld, true);
      setDragMode({ ...dragMode, currentWorld: target });
      setMeasurement({ start: dragMode.startWorld, end: target });
      return;
    }

    if (dragMode.kind === 'move-furniture') {
      const rawTarget = {
        x: rawWorld.x - dragMode.offsetWorld.x,
        y: rawWorld.y - dragMode.offsetWorld.y,
      };
      const snapped = snapEnabled
        ? snapPoint(rawTarget, Math.min(gridStep, 0.1))
        : { x: Number(rawTarget.x.toFixed(2)), y: Number(rawTarget.y.toFixed(2)) };
      updateFurniture(dragMode.id, { x: snapped.x, y: snapped.y }, false);
      return;
    }

    if (dragMode.kind === 'rotate-furniture') {
      const item = project.furniture.find((f) => f.id === dragMode.id);
      if (!item) return;
      const angleRad = Math.atan2(rawWorld.y - item.y, rawWorld.x - item.x);
      let deg = ((angleRad * 180) / Math.PI + 90 + 360) % 360;
      if (!e.shiftKey) {
        deg = Math.round(deg / 15) * 15;
      }
      updateFurniture(dragMode.id, { rotation: Math.round(deg) % 360 }, false);
      return;
    }

    if (dragMode.kind === 'resize-furniture') {
      const item = project.furniture.find((f) => f.id === dragMode.id);
      if (!item) return;
      const rad = (-item.rotation * Math.PI) / 180;
      const dx = rawWorld.x - item.x;
      const dy = rawWorld.y - item.y;
      const lx = Math.abs(dx * Math.cos(rad) - dy * Math.sin(rad));
      const ly = Math.abs(dx * Math.sin(rad) + dy * Math.cos(rad));
      const newW = Math.max(0.3, Math.min(6, Number((lx * 2).toFixed(2))));
      const newD = Math.max(0.3, Math.min(6, Number((ly * 2).toFixed(2))));
      updateFurniture(dragMode.id, { width: newW, depth: newD }, false);
    }
  };

  const handlePointerUp = () => {
    if (!dragMode) return;
    if (dragMode.kind === 'wall') {
      if (distance(dragMode.startWorld, dragMode.currentWorld) >= 0.25) {
        addWall(dragMode.startWorld, dragMode.currentWorld);
      }
    } else if (dragMode.kind === 'room') {
      const rw = Math.abs(dragMode.currentWorld.x - dragMode.startWorld.x);
      const rh = Math.abs(dragMode.currentWorld.y - dragMode.startWorld.y);
      if (rw >= 0.6 && rh >= 0.6) {
        addRoomRect(dragMode.startWorld, dragMode.currentWorld);
      }
    } else if (
      dragMode.kind === 'move-furniture' ||
      dragMode.kind === 'rotate-furniture' ||
      dragMode.kind === 'resize-furniture'
    ) {
      commitSnapshot(dragMode.snapshot);
    }
    setDragMode(null);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const rect = canvasRef.current!.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const worldBefore = screenToWorld(mx, my);
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextScale = Math.max(18, Math.min(180, scale * factor));
    setScale(nextScale);
    setOffset({
      x: mx - worldBefore.x * nextScale,
      y: my - worldBefore.y * nextScale,
    });
  };

  // HTML5 Drag & Drop from furniture sidebar
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const catalogType = e.dataTransfer.getData('text/furniture-type');
    if (!catalogType || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const world = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const snapped = getSnappedWorld(world, false);
    addFurniture(catalogType, snapped.x, snapped.y);
  };

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(size.width * dpr);
    canvas.height = Math.floor(size.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Clean warm architectural paper background
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, size.width, size.height);

    // 1. Grid
    if (showGrid) {
      const startX = Math.floor(-offset.x / scale) - 1;
      const endX = Math.ceil((size.width - offset.x) / scale) + 1;
      const startY = Math.floor(-offset.y / scale) - 1;
      const endY = Math.ceil((size.height - offset.y) / scale) + 1;

      // Minor 0.5m lines
      if (scale >= 34) {
        ctx.strokeStyle = '#eef2f6';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = startX; x <= endX; x += 0.5) {
          const sx = x * scale + offset.x;
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx, size.height);
        }
        for (let y = startY; y <= endY; y += 0.5) {
          const sy = y * scale + offset.y;
          ctx.moveTo(0, sy);
          ctx.lineTo(size.width, sy);
        }
        ctx.stroke();
      }

      // Major 1m lines
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = startX; x <= endX; x += 1) {
        const sx = x * scale + offset.x;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, size.height);
      }
      for (let y = startY; y <= endY; y += 1) {
        const sy = y * scale + offset.y;
        ctx.moveTo(0, sy);
        ctx.lineTo(size.width, sy);
      }
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(offset.x, offset.y);

    // 2. Rooms (floor fill + label + area)
    for (const room of project.rooms) {
      if (room.points.length < 3) continue;
      const mat = FLOOR_MATERIALS.find((m) => m.id === room.floorMaterial);
      const isSelected = selection?.type === 'room' && selection.id === room.id;

      ctx.beginPath();
      room.points.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x * scale, p.y * scale);
        else ctx.lineTo(p.x * scale, p.y * scale);
      });
      ctx.closePath();

      ctx.fillStyle = mat ? `${mat.previewColor}66` : '#e2e8f055';
      ctx.fill();

      // Architectural 2D floor material pattern clipped inside room polygon
      if (mat && scale >= 16) {
        ctx.save();
        ctx.clip();
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const p of room.points) {
          minX = Math.min(minX, p.x * scale);
          maxX = Math.max(maxX, p.x * scale);
          minY = Math.min(minY, p.y * scale);
          maxY = Math.max(maxY, p.y * scale);
        }
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.18)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        if (mat.group === 'wood') {
          const step = Math.max(7, scale * 0.22);
          if (room.floorLayPattern === 'herringbone' || mat.id === 'wood-herringbone') {
            for (let x = minX - (maxY - minY); x < maxX + (maxY - minY); x += step * 1.4) {
              ctx.moveTo(x, minY);
              ctx.lineTo(x + (maxY - minY), maxY);
            }
          } else {
            for (let y = minY; y <= maxY; y += step) {
              ctx.moveTo(minX, y);
              ctx.lineTo(maxX, y);
            }
          }
        } else if (mat.group === 'tile' || mat.id === 'stone-paver' || mat.id === 'outdoor-tile') {
          const tileM = room.floorTileSize === '80x80' ? 0.8 : room.floorTileSize === '30x60' ? 0.45 : 0.6;
          const step = Math.max(10, scale * tileM);
          for (let x = minX; x <= maxX; x += step) {
            ctx.moveTo(x, minY);
            ctx.lineTo(x, maxY);
          }
          for (let y = minY; y <= maxY; y += step) {
            ctx.moveTo(minX, y);
            ctx.lineTo(maxX, y);
          }
        } else if (mat.id === 'grass') {
          const step = Math.max(12, scale * 0.45);
          for (let x = minX + 4; x < maxX; x += step) {
            for (let y = minY + 4; y < maxY; y += step) {
              ctx.moveTo(x - 2, y + 2);
              ctx.lineTo(x, y - 3);
              ctx.lineTo(x + 2, y + 2);
            }
          }
        } else {
          const step = Math.max(16, scale * 0.6);
          for (let x = minX; x <= maxX; x += step) {
            ctx.moveTo(x, minY);
            ctx.lineTo(x, maxY);
          }
        }
        ctx.stroke();
        ctx.restore();
      }

      if (isSelected) {
        ctx.strokeStyle = '#4f46e5';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }

    // 3. Furniture (draw rugs first, then everything else)
    const sortedFurniture = [...project.furniture].sort((a, b) =>
      a.type === 'rug' ? -1 : b.type === 'rug' ? 1 : 0,
    );
    for (const item of sortedFurniture) {
      const isSelected = selection?.type === 'furniture' && selection.id === item.id;
      drawFurniture2D(ctx, item, scale, isSelected);
    }

    // 3b. Room labels + area badges rendered cleanly above furniture
    for (const room of project.rooms) {
      if (room.points.length < 3) continue;
      const center = polygonCentroid(room.points);
      const area = polygonArea(room.points);
      const cx = center.x * scale;
      const cy = center.y * scale;
      const nameFontSize = Math.max(10.5, Math.min(13, scale * 0.21));
      const areaFontSize = Math.max(9.5, Math.min(11.5, scale * 0.18));

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${nameFontSize}px "Be Vietnam Pro", sans-serif`;
      const nameW = ctx.measureText(room.name).width;
      const areaText = formatArea(area);
      ctx.font = `500 ${areaFontSize}px "Be Vietnam Pro", sans-serif`;
      const areaW = ctx.measureText(areaText).width;
      const pillW = Math.max(nameW, areaW) + 16;
      const pillH = nameFontSize + areaFontSize + 12;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
      ctx.beginPath();
      ctx.roundRect(cx - pillW / 2, cy - pillH / 2, pillW, pillH, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `600 ${nameFontSize}px "Be Vietnam Pro", sans-serif`;
      ctx.fillStyle = '#0f172a';
      ctx.fillText(room.name, cx, cy - areaFontSize * 0.55);

      ctx.font = `500 ${areaFontSize}px "Be Vietnam Pro", sans-serif`;
      ctx.fillStyle = '#4f46e5';
      ctx.fillText(areaText, cx, cy + nameFontSize * 0.55);
      ctx.restore();
    }

    // 4. Walls
    for (const wall of project.walls) {
      const len = wallLength(wall);
      if (len < 0.01) continue;
      const angle = wallAngle(wall);
      const isSelected = selection?.type === 'wall' && selection.id === wall.id;
      const thickPx = Math.max(4, wall.thickness * scale);

      ctx.save();
      ctx.translate(wall.start.x * scale, wall.start.y * scale);
      ctx.rotate(angle);

      // Wall body
      ctx.fillStyle = isSelected ? '#4f46e5' : '#1e293b';
      ctx.fillRect(-thickPx / 2, -thickPx / 2, len * scale + thickPx, thickPx);

      // Inner crisp wall core + architectural 45-degree diagonal wall hatch
      ctx.fillStyle = isSelected ? '#818cf8' : '#e2e8f0';
      ctx.fillRect(0, -thickPx / 2 + 1.5, len * scale, Math.max(1, thickPx - 3));
      if (thickPx >= 5) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, -thickPx / 2 + 1.5, len * scale, Math.max(1, thickPx - 3));
        ctx.clip();
        ctx.strokeStyle = isSelected ? '#4338ca' : '#475569';
        ctx.lineWidth = 0.85;
        const hatchStep = Math.max(4, thickPx * 0.65);
        ctx.beginPath();
        for (let hx = -thickPx; hx < len * scale + thickPx; hx += hatchStep) {
          ctx.moveTo(hx, -thickPx / 2);
          ctx.lineTo(hx + thickPx, thickPx / 2);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Dimension label along wall
      if (showDimensions && len >= 0.5) {
        ctx.save();
        const midX = (len * scale) / 2;
        const labelOffset = -thickPx / 2 - 11;
        ctx.translate(midX, labelOffset);
        // Keep text upright
        if (angle > Math.PI / 2 || angle < -Math.PI / 2) {
          ctx.rotate(Math.PI);
        }
        const label = formatMeters(len);
        ctx.font = '600 10.5px "Be Vietnam Pro", sans-serif';
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.roundRect(-tw / 2 - 4, -8, tw + 8, 16, 4);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, 0.5);
        ctx.restore();
      }

      ctx.restore();
    }

    // 5. Openings (Doors & Windows)
    const drawOpeningOnWall = (wall: Wall, op: Opening, isSelected: boolean, isGhost = false) => {
      const len = wallLength(wall);
      if (len < 0.1) return;
      const angle = wallAngle(wall);
      const thickPx = Math.max(5, wall.thickness * scale);
      const opW = Math.min(op.width, len - 0.1) * scale;
      const cx = op.position * len * scale;
      const isWindow = op.type.startsWith('window');

      ctx.save();
      ctx.translate(wall.start.x * scale, wall.start.y * scale);
      ctx.rotate(angle);
      ctx.globalAlpha = isGhost ? 0.65 : 1;

      // Punch clean gap in wall
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - opW / 2, -thickPx / 2 - 1, opW, thickPx + 2);

      if (isWindow) {
        // Architectural window symbol
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(cx - opW / 2, -thickPx / 2 + 1, opW, thickPx - 2);
        ctx.strokeStyle = isSelected ? '#4f46e5' : '#0284c7';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(cx - opW / 2, -thickPx / 2 + 1, opW, thickPx - 2);
        // Center glass line
        ctx.beginPath();
        ctx.moveTo(cx - opW / 2, 0);
        ctx.lineTo(cx + opW / 2, 0);
        ctx.stroke();
      } else if (op.type === 'door-sliding') {
        // Sliding door double tracks
        ctx.strokeStyle = isSelected ? '#4f46e5' : '#0f766e';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - opW / 2, -2.5);
        ctx.lineTo(cx + opW * 0.08, -2.5);
        ctx.moveTo(cx - opW * 0.08, 2.5);
        ctx.lineTo(cx + opW / 2, 2.5);
        ctx.stroke();
      } else if (op.type === 'door-double') {
        const dir = op.flip ? -1 : 1;
        const leaf = opW / 2;
        ctx.strokeStyle = isSelected ? '#4f46e5' : '#b45309';
        ctx.lineWidth = 2;
        // Left leaf
        ctx.beginPath();
        ctx.moveTo(cx - opW / 2, 0);
        ctx.lineTo(cx - opW / 2, dir * leaf);
        // Right leaf
        ctx.moveTo(cx + opW / 2, 0);
        ctx.lineTo(cx + opW / 2, dir * leaf);
        ctx.stroke();
        // Swing arcs
        ctx.lineWidth = 1.1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(cx - opW / 2, 0, leaf, dir > 0 ? 0 : -Math.PI / 2, dir > 0 ? Math.PI / 2 : 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + opW / 2, 0, leaf, dir > 0 ? Math.PI / 2 : Math.PI, dir > 0 ? Math.PI : Math.PI * 1.5);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Single door
        const dir = op.flip ? -1 : 1;
        ctx.strokeStyle = isSelected ? '#4f46e5' : '#b45309';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - opW / 2, 0);
        ctx.lineTo(cx - opW / 2, dir * opW);
        ctx.stroke();
        ctx.lineWidth = 1.1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(
          cx - opW / 2,
          0,
          opW,
          dir > 0 ? 0 : -Math.PI / 2,
          dir > 0 ? Math.PI / 2 : 0,
        );
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
    };

    for (const op of project.openings) {
      const wall = project.walls.find((w) => w.id === op.wallId);
      if (!wall) continue;
      const isSelected = selection?.type === 'opening' && selection.id === op.id;
      drawOpeningOnWall(wall, op, isSelected, false);
    }

    // Hover preview for Door / Window placement
    if (hoverOpeningPreview && (activeTool === 'door' || activeTool === 'window')) {
      const previewOp: Opening = {
        id: 'preview',
        wallId: hoverOpeningPreview.wall.id,
        type: activeTool === 'door' ? 'door-single' : 'window-standard',
        position: hoverOpeningPreview.t,
        width: activeTool === 'door' ? 0.9 : 1.3,
        height: 2.1,
        sillHeight: activeTool === 'door' ? 0 : 0.9,
      };
      drawOpeningOnWall(hoverOpeningPreview.wall, previewOp, true, true);
    }

    // 6. Active drawing previews (Wall / Room / Measure)
    if (dragMode?.kind === 'wall') {
      const { startWorld, currentWorld } = dragMode;
      const len = distance(startWorld, currentWorld);
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = Math.max(5, 0.16 * scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(startWorld.x * scale, startWorld.y * scale);
      ctx.lineTo(currentWorld.x * scale, currentWorld.y * scale);
      ctx.stroke();

      // Live length badge
      const mx = ((startWorld.x + currentWorld.x) / 2) * scale;
      const my = ((startWorld.y + currentWorld.y) / 2) * scale - 18;
      const text = formatMeters(len);
      ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
      const tw = ctx.measureText(text).width;
      ctx.fillStyle = '#4f46e5';
      ctx.beginPath();
      ctx.roundRect(mx - tw / 2 - 8, my - 11, tw + 16, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, mx, my);
    }

    if (dragMode?.kind === 'room') {
      const { startWorld, currentWorld } = dragMode;
      const x = Math.min(startWorld.x, currentWorld.x) * scale;
      const y = Math.min(startWorld.y, currentWorld.y) * scale;
      const w = Math.abs(currentWorld.x - startWorld.x) * scale;
      const h = Math.abs(currentWorld.y - startWorld.y) * scale;
      const wm = Math.abs(currentWorld.x - startWorld.x);
      const hm = Math.abs(currentWorld.y - startWorld.y);

      ctx.fillStyle = 'rgba(79, 70, 229, 0.14)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);

      const label = `${wm.toFixed(2)}m × ${hm.toFixed(2)}m (${(wm * hm).toFixed(1)} m²)`;
      ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = '#4f46e5';
      ctx.beginPath();
      ctx.roundRect(x + w / 2 - tw / 2 - 8, y + h / 2 - 12, tw + 16, 24, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + w / 2, y + h / 2);
    }

    if (measurement) {
      const { start, end } = measurement;
      const len = distance(start, end);
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(start.x * scale, start.y * scale);
      ctx.lineTo(end.x * scale, end.y * scale);
      ctx.stroke();
      ctx.setLineDash([]);

      // Endpoints
      ctx.fillStyle = '#0ea5e9';
      for (const pt of [start, end]) {
        ctx.beginPath();
        ctx.arc(pt.x * scale, pt.y * scale, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      const mx = ((start.x + end.x) / 2) * scale;
      const my = ((start.y + end.y) / 2) * scale - 16;
      const text = `Đo: ${formatMeters(len)}`;
      ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
      const tw = ctx.measureText(text).width;
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.roundRect(mx - tw / 2 - 8, my - 11, tw + 16, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, mx, my);
    }

    // Snap cursor crosshair for Wall/Room/Measure
    if (
      hoverWorld &&
      (activeTool === 'wall' || activeTool === 'room' || activeTool === 'measure') &&
      !dragMode
    ) {
      const snapped = getSnappedWorld(hoverWorld, true);
      ctx.beginPath();
      ctx.arc(snapped.x * scale, snapped.y * scale, 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(79, 70, 229, 0.25)';
      ctx.fill();
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    ctx.restore();
  }, [
    size,
    scale,
    offset,
    showGrid,
    showDimensions,
    project,
    selection,
    dragMode,
    measurement,
    hoverWorld,
    hoverOpeningPreview,
    activeTool,
    getSnappedWorld,
  ]);

  const cursorClass =
    spacePressed || activeTool === 'pan' || dragMode?.kind === 'pan'
      ? 'cursor-grab active:cursor-grabbing'
      : pendingDropFurnitureType ||
          activeTool === 'wall' ||
          activeTool === 'room' ||
          activeTool === 'measure' ||
          activeTool === 'door' ||
          activeTool === 'window'
        ? 'cursor-crosshair'
        : 'cursor-default';

  return (
    <div
      ref={containerRef}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className="relative h-full w-full overflow-hidden bg-slate-50 select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        className={`block h-full w-full touch-none ${cursorClass}`}
      />

      {/* Active tool / placement hint banner */}
      {pendingDropFurnitureType && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white shadow-lg">
          Nhấp vào vị trí bất kỳ trên mặt bằng để đặt nội thất (Esc để hủy)
        </div>
      )}

      {!pendingDropFurnitureType && activeTool !== 'select' && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/85 px-4 py-1.5 text-xs font-medium text-white shadow-md backdrop-blur">
          {activeTool === 'wall' && 'Kéo thả trên bản vẽ để vẽ tường mới'}
          {activeTool === 'room' && 'Kéo thả hình chữ nhật để tạo phòng mới kèm tường & tính m²'}
          {activeTool === 'door' && 'Di chuột lên bức tường và nhấp để đặt cửa đi'}
          {activeTool === 'window' && 'Di chuột lên bức tường và nhấp để đặt cửa sổ'}
          {activeTool === 'measure' && 'Kéo thả giữa hai điểm để đo khoảng cách (mét)'}
          {activeTool === 'pan' && 'Kéo để di chuyển khung nhìn bản vẽ'}
        </div>
      )}

      {/* Bottom-left metric scale bar & coordinates */}
      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-3 rounded-lg border border-slate-200 bg-white/90 px-3 py-1.5 text-xs text-slate-600 shadow-sm backdrop-blur">
        <div className="flex items-center gap-1.5">
          <div
            className="h-1.5 border-x border-b border-slate-700"
            style={{ width: `${Math.round(scale)}px` }}
          />
          <span className="font-semibold text-slate-800">1 m</span>
        </div>
        {hoverWorld && (
          <span className="hidden border-l border-slate-200 pl-3 font-mono text-[11px] text-slate-500 sm:inline">
            X: {hoverWorld.x.toFixed(2)}m &nbsp; Y: {hoverWorld.y.toFixed(2)}m
          </span>
        )}
      </div>

      {/* Bottom-right zoom controls */}
      <div className="absolute right-3 bottom-3 flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-sm backdrop-blur">
        <button
          type="button"
          onClick={() => setScale((s) => Math.max(18, s * 0.85))}
          title="Thu nhỏ"
          className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="min-w-[44px] text-center text-xs font-semibold text-slate-700">
          {Math.round((scale / 56) * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setScale((s) => Math.min(180, s * 1.18))}
          title="Phóng to"
          className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <Plus className="h-4 w-4" />
        </button>
        <div className="mx-0.5 h-4 w-px bg-slate-200" />
        <button
          type="button"
          onClick={fitToView}
          title="Căn giữa toàn bộ mặt bằng"
          className="rounded-lg p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
        {measurement && (
          <button
            type="button"
            onClick={() => setMeasurement(null)}
            title="Xóa đường đo"
            className="rounded-lg p-1.5 text-sky-600 transition hover:bg-sky-50"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};
