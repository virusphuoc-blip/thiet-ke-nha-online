import { create } from 'zustand';
import { DEFAULT_WALL_COLOR, DEFAULT_WALL_HEIGHT, DEFAULT_WALL_THICKNESS } from '../constants/app';
import { getCatalogItem } from '../data/furnitureCatalog';
import { HOUSE_TEMPLATES, createEmptyProject } from '../data/templates';
import type {
  CameraPreset,
  FloorMaterialId,
  FurnitureItem,
  LightingMood,
  Measurement,
  Opening,
  OpeningType,
  Point2D,
  ProjectData,
  Room,
  SavedProjectEntry,
  Selection,
  ToolType,
  ViewMode,
  Wall,
} from '../types/floorplan';
import { createId, isWallDuplicate } from '../utils/geometry';
import {
  deleteSavedProject,
  loadCurrentProject,
  loadSavedProjects,
  saveCurrentProject,
  upsertSavedProject,
} from '../utils/storage';

const MAX_HISTORY = 50;

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface FloorPlanState {
  project: ProjectData;
  past: ProjectData[];
  future: ProjectData[];
  savedProjects: SavedProjectEntry[];

  viewMode: ViewMode;
  activeTool: ToolType;
  selection: Selection | null;
  measurement: Measurement | null;

  // 2D grid & display settings
  showGrid: boolean;
  snapEnabled: boolean;
  gridStep: number;
  showDimensions: boolean;

  // 3D display settings
  shadowsEnabled: boolean;
  lightingMood: LightingMood;
  walkMode: boolean;
  wallCutaway: boolean;
  cameraPreset: CameraPreset;
  cameraTrigger: number;

  // UI modals & notifications
  activeModal: 'templates' | 'projects' | 'shortcuts' | null;
  toast: ToastMessage | null;
  pendingDropFurnitureType: string | null;

  // Actions
  setViewMode: (mode: ViewMode) => void;
  setActiveTool: (tool: ToolType) => void;
  setSelection: (selection: Selection | null) => void;
  setMeasurement: (measurement: Measurement | null) => void;
  setShowGrid: (v: boolean) => void;
  setSnapEnabled: (v: boolean) => void;
  setGridStep: (step: number) => void;
  setShowDimensions: (v: boolean) => void;
  setShadowsEnabled: (v: boolean) => void;
  setLightingMood: (mood: LightingMood) => void;
  setWalkMode: (v: boolean) => void;
  setWallCutaway: (v: boolean) => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  setActiveModal: (modal: 'templates' | 'projects' | 'shortcuts' | null) => void;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
  clearToast: () => void;
  setPendingDropFurnitureType: (type: string | null) => void;

  // Project mutations (recorded in undo/redo)
  setProjectName: (name: string) => void;
  addWall: (start: Point2D, end: Point2D) => Wall;
  updateWall: (id: string, patch: Partial<Wall>, recordHistory?: boolean) => void;
  addRoomRect: (p1: Point2D, p2: Point2D, name?: string, floorMaterial?: FloorMaterialId) => Room;
  updateRoom: (id: string, patch: Partial<Room>, recordHistory?: boolean) => void;
  addOpening: (wallId: string, type: OpeningType, position: number) => Opening;
  updateOpening: (id: string, patch: Partial<Opening>, recordHistory?: boolean) => void;
  addFurniture: (catalogType: string, x: number, y: number) => FurnitureItem | null;
  updateFurniture: (id: string, patch: Partial<FurnitureItem>, recordHistory?: boolean) => void;
  duplicateFurniture: (id: string) => void;
  deleteSelected: () => void;
  deleteItem: (selection: Selection) => void;
  commitSnapshot: (previous: ProjectData) => void;

  // Undo/Redo
  undo: () => void;
  redo: () => void;

  // Project management
  loadTemplate: (templateId: string) => void;
  newEmptyProject: () => void;
  saveToLibrary: () => void;
  loadFromLibrary: (id: string) => void;
  removeFromLibrary: (id: string) => void;
  importProject: (data: ProjectData) => void;
}

function getInitialProject(): ProjectData {
  const stored = loadCurrentProject();
  if (stored) return stored;
  return HOUSE_TEMPLATES[0].create();
}

function cloneProject(p: ProjectData): ProjectData {
  return JSON.parse(JSON.stringify(p)) as ProjectData;
}

export const useFloorPlanStore = create<FloorPlanState>((set, get) => {
  const applyMutation = (mutator: (draft: ProjectData) => void, recordHistory = true) => {
    const current = get().project;
    const next = cloneProject(current);
    mutator(next);
    next.updatedAt = new Date().toISOString();
    saveCurrentProject(next);

    if (recordHistory) {
      const past = [...get().past, current].slice(-MAX_HISTORY);
      set({ project: next, past, future: [] });
    } else {
      set({ project: next });
    }
  };

  return {
    project: getInitialProject(),
    past: [],
    future: [],
    savedProjects: loadSavedProjects(),

    viewMode: '2d',
    activeTool: 'select',
    selection: null,
    measurement: null,

    showGrid: true,
    snapEnabled: true,
    gridStep: 0.25,
    showDimensions: true,

    shadowsEnabled: true,
    lightingMood: 'day',
    walkMode: false,
    wallCutaway: false,
    cameraPreset: 'overview',
    cameraTrigger: 0,

    activeModal: null,
    toast: null,
    pendingDropFurnitureType: null,

    setViewMode: (viewMode) => set({ viewMode, walkMode: viewMode === '2d' ? false : get().walkMode }),
    setActiveTool: (activeTool) => set({ activeTool }),
    setSelection: (selection) => set({ selection }),
    setMeasurement: (measurement) => set({ measurement }),
    setShowGrid: (showGrid) => set({ showGrid }),
    setSnapEnabled: (snapEnabled) => set({ snapEnabled }),
    setGridStep: (gridStep) => set({ gridStep }),
    setShowDimensions: (showDimensions) => set({ showDimensions }),
    setShadowsEnabled: (shadowsEnabled) => set({ shadowsEnabled }),
    setLightingMood: (lightingMood) => set({ lightingMood }),
    setWalkMode: (walkMode) => set({ walkMode }),
    setWallCutaway: (wallCutaway) => set({ wallCutaway }),
    triggerCameraPreset: (cameraPreset) =>
      set((s) => ({ cameraPreset, walkMode: false, cameraTrigger: s.cameraTrigger + 1 })),
    setActiveModal: (activeModal) => set({ activeModal }),
    showToast: (text, tone = 'info') => set({ toast: { id: createId('toast'), text, tone } }),
    clearToast: () => set({ toast: null }),
    setPendingDropFurnitureType: (pendingDropFurnitureType) => set({ pendingDropFurnitureType }),

    setProjectName: (name) => {
      applyMutation((draft) => {
        draft.name = name;
      }, false);
    },

    addWall: (start, end) => {
      const wall: Wall = {
        id: createId('wall'),
        start,
        end,
        thickness: DEFAULT_WALL_THICKNESS,
        height: DEFAULT_WALL_HEIGHT,
        color: DEFAULT_WALL_COLOR,
      };
      applyMutation((draft) => {
        draft.walls.push(wall);
      });
      set({ selection: { type: 'wall', id: wall.id } });
      return wall;
    },

    updateWall: (id, patch, recordHistory = true) => {
      applyMutation((draft) => {
        const w = draft.walls.find((item) => item.id === id);
        if (w) Object.assign(w, patch);
      }, recordHistory);
    },

    addRoomRect: (p1, p2, name, floorMaterial = 'wood-oak') => {
      const minX = Math.min(p1.x, p2.x);
      const maxX = Math.max(p1.x, p2.x);
      const minY = Math.min(p1.y, p2.y);
      const maxY = Math.max(p1.y, p2.y);

      const corners: Point2D[] = [
        { x: minX, y: minY },
        { x: maxX, y: minY },
        { x: maxX, y: maxY },
        { x: minX, y: maxY },
      ];

      const roomIndex = get().project.rooms.length + 1;
      const room: Room = {
        id: createId('room'),
        name: name || `Phòng ${roomIndex}`,
        points: corners,
        floorMaterial,
      };

      applyMutation((draft) => {
        draft.rooms.push(room);
        const edges: [Point2D, Point2D][] = [
          [corners[0], corners[1]],
          [corners[1], corners[2]],
          [corners[2], corners[3]],
          [corners[3], corners[0]],
        ];
        for (const [a, b] of edges) {
          if (!isWallDuplicate(a, b, draft.walls)) {
            draft.walls.push({
              id: createId('wall'),
              start: a,
              end: b,
              thickness: DEFAULT_WALL_THICKNESS,
              height: DEFAULT_WALL_HEIGHT,
              color: DEFAULT_WALL_COLOR,
            });
          }
        }
      });

      set({ selection: { type: 'room', id: room.id } });
      return room;
    },

    updateRoom: (id, patch, recordHistory = true) => {
      applyMutation((draft) => {
        const r = draft.rooms.find((item) => item.id === id);
        if (r) Object.assign(r, patch);
      }, recordHistory);
    },

    addOpening: (wallId, type, position) => {
      const isWindow = type.startsWith('window');
      const defaults: Record<OpeningType, { width: number; height: number; sillHeight: number }> = {
        'door-single': { width: 0.9, height: 2.1, sillHeight: 0 },
        'door-double': { width: 1.4, height: 2.2, sillHeight: 0 },
        'door-sliding': { width: 1.8, height: 2.2, sillHeight: 0 },
        'window-standard': { width: 1.3, height: 1.35, sillHeight: 0.9 },
        'window-wide': { width: 2.0, height: 1.45, sillHeight: 0.85 },
      };
      const cfg = defaults[type];
      const opening: Opening = {
        id: createId(isWindow ? 'win' : 'door'),
        wallId,
        type,
        position: Math.max(0.08, Math.min(0.92, position)),
        width: cfg.width,
        height: cfg.height,
        sillHeight: cfg.sillHeight,
        flip: false,
      };
      applyMutation((draft) => {
        draft.openings.push(opening);
      });
      set({ selection: { type: 'opening', id: opening.id } });
      return opening;
    },

    updateOpening: (id, patch, recordHistory = true) => {
      applyMutation((draft) => {
        const op = draft.openings.find((item) => item.id === id);
        if (op) Object.assign(op, patch);
      }, recordHistory);
    },

    addFurniture: (catalogType, x, y) => {
      const cat = getCatalogItem(catalogType);
      if (!cat) return null;
      const item: FurnitureItem = {
        id: createId('furn'),
        type: cat.type,
        name: cat.name,
        category: cat.category,
        x: Number(x.toFixed(2)),
        y: Number(y.toFixed(2)),
        width: cat.width,
        depth: cat.depth,
        height: cat.height,
        rotation: 0,
        color: cat.defaultColor,
        secondaryColor: cat.secondaryColor,
      };
      applyMutation((draft) => {
        draft.furniture.push(item);
      });
      set({ selection: { type: 'furniture', id: item.id }, activeTool: 'select' });
      return item;
    },

    updateFurniture: (id, patch, recordHistory = true) => {
      applyMutation((draft) => {
        const f = draft.furniture.find((item) => item.id === id);
        if (f) Object.assign(f, patch);
      }, recordHistory);
    },

    duplicateFurniture: (id) => {
      const source = get().project.furniture.find((f) => f.id === id);
      if (!source) return;
      const copy: FurnitureItem = {
        ...source,
        id: createId('furn'),
        x: Number((source.x + 0.4).toFixed(2)),
        y: Number((source.y + 0.4).toFixed(2)),
      };
      applyMutation((draft) => {
        draft.furniture.push(copy);
      });
      set({ selection: { type: 'furniture', id: copy.id } });
    },

    deleteSelected: () => {
      const sel = get().selection;
      if (!sel) return;
      get().deleteItem(sel);
    },

    deleteItem: (sel) => {
      applyMutation((draft) => {
        if (sel.type === 'wall') {
          draft.walls = draft.walls.filter((w) => w.id !== sel.id);
          draft.openings = draft.openings.filter((o) => o.wallId !== sel.id);
        } else if (sel.type === 'opening') {
          draft.openings = draft.openings.filter((o) => o.id !== sel.id);
        } else if (sel.type === 'room') {
          draft.rooms = draft.rooms.filter((r) => r.id !== sel.id);
        } else if (sel.type === 'furniture') {
          draft.furniture = draft.furniture.filter((f) => f.id !== sel.id);
        }
      });
      set({ selection: null });
    },

    commitSnapshot: (previous) => {
      const past = [...get().past, previous].slice(-MAX_HISTORY);
      saveCurrentProject(get().project);
      set({ past, future: [] });
    },

    undo: () => {
      const { past, project, future } = get();
      if (past.length === 0) return;
      const prev = past[past.length - 1];
      saveCurrentProject(prev);
      set({
        project: prev,
        past: past.slice(0, -1),
        future: [project, ...future].slice(0, MAX_HISTORY),
        selection: null,
      });
    },

    redo: () => {
      const { past, project, future } = get();
      if (future.length === 0) return;
      const next = future[0];
      saveCurrentProject(next);
      set({
        project: next,
        past: [...past, project].slice(-MAX_HISTORY),
        future: future.slice(1),
        selection: null,
      });
    },

    loadTemplate: (templateId) => {
      const tpl = HOUSE_TEMPLATES.find((t) => t.id === templateId);
      if (!tpl) return;
      const next = tpl.create();
      next.id = createId('proj');
      const current = get().project;
      saveCurrentProject(next);
      set({
        project: next,
        past: [...get().past, current].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        activeModal: null,
        cameraTrigger: get().cameraTrigger + 1,
      });
      get().showToast(`Đã mở mẫu "${tpl.name}"`, 'success');
    },

    newEmptyProject: () => {
      const next = createEmptyProject();
      const current = get().project;
      saveCurrentProject(next);
      set({
        project: next,
        past: [...get().past, current].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        activeModal: null,
        activeTool: 'room',
      });
      get().showToast('Đã tạo dự án trống mới — chọn công cụ Vẽ phòng để bắt đầu', 'info');
    },

    saveToLibrary: () => {
      const updated = upsertSavedProject(get().project);
      set({ savedProjects: updated });
      get().showToast(`Đã lưu "${get().project.name}" vào danh sách dự án`, 'success');
    },

    loadFromLibrary: (id) => {
      const entry = get().savedProjects.find((p) => p.id === id);
      if (!entry) return;
      const next = cloneProject(entry.data);
      saveCurrentProject(next);
      set({
        project: next,
        past: [...get().past, get().project].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        activeModal: null,
        cameraTrigger: get().cameraTrigger + 1,
      });
      get().showToast(`Đã tải dự án "${next.name}"`, 'success');
    },

    removeFromLibrary: (id) => {
      const updated = deleteSavedProject(id);
      set({ savedProjects: updated });
      get().showToast('Đã xóa dự án khỏi danh sách đã lưu', 'info');
    },

    importProject: (data) => {
      const next = cloneProject(data);
      saveCurrentProject(next);
      set({
        project: next,
        past: [...get().past, get().project].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        activeModal: null,
        cameraTrigger: get().cameraTrigger + 1,
      });
      get().showToast(`Đã nhập dự án "${next.name}"`, 'success');
    },
  };
});
