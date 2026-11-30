import { create } from 'zustand';
import {
  COST_TIERS,
  DEFAULT_EXTERIOR_COLOR,
  DEFAULT_WALL_COLOR,
  DEFAULT_WALL_HEIGHT,
  DEFAULT_WALL_THICKNESS,
} from '../constants/app';
import { getCatalogItem } from '../data/furnitureCatalog';
import { HOUSE_TEMPLATES, createEmptyProject } from '../data/templates';
import {
  deleteCloudProject,
  listCloudProjects,
  saveCloudProject,
} from '../services/cloudProjects';
import type {
  CameraPreset,
  CostSettings,
  CostTier,
  FloorMaterialId,
  FurnitureItem,
  HouseSpecs,
  LightingMood,
  Measurement,
  Opening,
  OpeningType,
  Point2D,
  ProjectData,
  ProjectVersion,
  Room,
  SavedProjectEntry,
  Selection,
  ToolType,
  ViewMode,
  Wall,
} from '../types/floorplan';
import type { FloorLayPattern, FloorTileSize } from '../constants/app';
import { estimateConstructionCost } from '../utils/costEstimator';
import { parseShareLinkFromHash } from '../utils/dossierExport';
import { captureCurrentThumbnail } from '../utils/exportRegistry';
import { createId, isWallDuplicate } from '../utils/geometry';
import { generateHouseFromSpecs } from '../utils/houseGenerator';
import {
  deleteLocalProject,
  loadCurrentProject,
  loadSavedProjects,
  normalizeProjectData,
  saveCurrentProject,
  upsertLocalProject,
} from '../utils/storage';

const MAX_HISTORY = 50;

export type ActiveModalType =
  | 'new-project'
  | 'templates'
  | 'projects'
  | 'cost'
  | 'auth'
  | 'shortcuts'
  | 'fengshui'
  | 'advisor'
  | 'versions'
  | 'dossier'
  | null;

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
  cloudSyncing: boolean;

  viewMode: ViewMode;
  activeTool: ToolType;
  selection: Selection | null;
  measurement: Measurement | null;

  // 2D settings
  showGrid: boolean;
  snapEnabled: boolean;
  gridStep: number;
  showDimensions: boolean;

  // 3D settings
  shadowsEnabled: boolean;
  lightingMood: LightingMood;
  walkMode: boolean;
  wallCutaway: boolean;
  transparentWalls: boolean;
  wallOpacity: number;
  showRoof: boolean;
  cameraPreset: CameraPreset;
  cameraTrigger: number;

  // UI
  activeModal: ActiveModalType;
  toast: ToastMessage | null;
  pendingDropFurnitureType: string | null;

  // View & UI setters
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
  setTransparentWalls: (v: boolean) => void;
  setWallOpacity: (v: number) => void;
  setShowRoof: (v: boolean) => void;
  triggerCameraPreset: (preset: CameraPreset) => void;
  setActiveModal: (modal: ActiveModalType) => void;
  showToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
  clearToast: () => void;
  setPendingDropFurnitureType: (type: string | null) => void;

  // Project mutations
  setProjectName: (name: string) => void;
  updateSpecs: (patch: Partial<HouseSpecs>, recordHistory?: boolean) => void;
  applyPaintToAllWalls: (color: string, side: 'interior' | 'exterior') => void;
  applyFloorToAllRooms: (
    floorMaterial: FloorMaterialId,
    floorTileSize?: FloorTileSize,
    floorLayPattern?: FloorLayPattern,
    floorTint?: string,
  ) => void;
  saveProjectVersion: (label?: string) => void;
  restoreProjectVersion: (versionId: string) => void;
  deleteProjectVersion: (versionId: string) => void;
  updateCostSettings: (patch: Partial<CostSettings>) => void;
  setCostTier: (tier: CostTier) => void;
  addWall: (start: Point2D, end: Point2D) => Wall;
  updateWall: (id: string, patch: Partial<Wall>, recordHistory?: boolean) => void;
  addRoomRect: (
    p1: Point2D,
    p2: Point2D,
    name?: string,
    floorMaterial?: FloorMaterialId,
  ) => Room;
  updateRoom: (id: string, patch: Partial<Room>, recordHistory?: boolean) => void;
  addOpening: (wallId: string, type: OpeningType, position: number) => Opening;
  updateOpening: (id: string, patch: Partial<Opening>, recordHistory?: boolean) => void;
  addFurniture: (
    catalogType: string,
    x: number,
    y: number,
    variantColors?: { color: string; secondaryColor?: string },
  ) => FurnitureItem | null;
  updateFurniture: (id: string, patch: Partial<FurnitureItem>, recordHistory?: boolean) => void;
  duplicateFurniture: (id: string) => void;
  deleteSelected: () => void;
  deleteItem: (selection: Selection) => void;
  commitSnapshot: (previous: ProjectData) => void;

  // Undo/Redo
  undo: () => void;
  redo: () => void;

  // Project creation, templates & library (local + cloud)
  createFromSpecs: (name: string, specs: Partial<HouseSpecs>, uid?: string | null) => Promise<void>;
  loadTemplate: (templateId: string, customName?: string) => void;
  newEmptyProject: (name: string) => void;
  saveToLibrary: (uid?: string | null) => Promise<void>;
  syncCloudProjects: (uid: string | null) => Promise<void>;
  loadFromLibrary: (id: string) => void;
  renameSavedProject: (id: string, newName: string, uid?: string | null) => Promise<void>;
  duplicateSavedProject: (id: string, uid?: string | null) => Promise<void>;
  removeFromLibrary: (id: string, uid?: string | null) => Promise<void>;
  importProject: (data: ProjectData) => void;
}

function getInitialProject(): ProjectData {
  const shared = parseShareLinkFromHash();
  if (shared) {
    return normalizeProjectData(shared);
  }
  const stored = loadCurrentProject();
  if (stored) return stored;
  // Default starter: Modern 2-story Villa / House in 3D so users immediately see an architectural showcase
  return HOUSE_TEMPLATES[6].create('Biệt thự hiện đại 2 tầng 12×18m');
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
    cloudSyncing: false,

    viewMode: '3d',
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
    transparentWalls: false,
    wallOpacity: 28,
    showRoof: true,
    cameraPreset: 'overview',
    cameraTrigger: 0,

    activeModal: null,
    toast: null,
    pendingDropFurnitureType: null,

    setViewMode: (viewMode) =>
      set({ viewMode, walkMode: viewMode === '2d' ? false : get().walkMode }),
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
    setTransparentWalls: (transparentWalls) => set({ transparentWalls }),
    setWallOpacity: (wallOpacity) =>
      set({ wallOpacity: Math.max(0, Math.min(100, wallOpacity)) }),
    setShowRoof: (showRoof) => set({ showRoof }),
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

    updateSpecs: (patch, recordHistory = true) => {
      applyMutation((draft) => {
        const nextSpecs = { ...draft.specs, ...patch };
        if (patch.landWidth !== undefined || patch.landDepth !== undefined) {
          nextSpecs.landArea = Number((nextSpecs.landWidth * nextSpecs.landDepth).toFixed(1));
        }
        if (
          (patch.buildingArea !== undefined || patch.floors !== undefined) &&
          patch.totalFloorArea === undefined
        ) {
          nextSpecs.totalFloorArea = Number((nextSpecs.buildingArea * nextSpecs.floors).toFixed(1));
        }
        draft.specs = nextSpecs;
        if (patch.exteriorWallColor) {
          draft.walls.forEach((w) => {
            w.exteriorColor = patch.exteriorWallColor;
          });
        }
      }, recordHistory);
    },

    applyPaintToAllWalls: (color, side) => {
      applyMutation((draft) => {
        if (side === 'exterior') {
          draft.specs.exteriorWallColor = color;
          draft.walls.forEach((w) => {
            w.exteriorColor = color;
          });
        } else {
          draft.walls.forEach((w) => {
            w.color = color;
          });
        }
      });
    },

    applyFloorToAllRooms: (floorMaterial, floorTileSize, floorLayPattern, floorTint) => {
      applyMutation((draft) => {
        draft.rooms.forEach((r) => {
          r.floorMaterial = floorMaterial;
          if (floorTileSize) r.floorTileSize = floorTileSize;
          if (floorLayPattern) r.floorLayPattern = floorLayPattern;
          if (floorTint !== undefined) r.floorTint = floorTint;
        });
      });
      get().showToast('Đã áp dụng vật liệu sàn cho toàn bộ các phòng', 'success');
    },

    saveProjectVersion: (label) => {
      const current = get().project;
      const cost = estimateConstructionCost(
        current.specs,
        current.costSettings,
        current.furniture,
        current.rooms,
      );
      const { versions: existing = [], ...snapshot } = cloneProject(current);
      const nextVersion: ProjectVersion = {
        id: createId('ver'),
        label: label?.trim() || `Phiên bản #${existing.length + 1}`,
        createdAt: new Date().toISOString(),
        totalCost: cost.totalCost,
        totalFloorArea: current.specs.totalFloorArea,
        floors: current.specs.floors,
        furnitureCount: current.furniture.length,
        snapshot,
      };
      applyMutation((draft) => {
        draft.versions = [nextVersion, ...(draft.versions ?? [])].slice(0, 12);
      }, false);
      get().showToast(`Đã lưu "${nextVersion.label}" để so sánh`, 'success');
    },

    restoreProjectVersion: (versionId) => {
      const current = get().project;
      const found = (current.versions ?? []).find((v) => v.id === versionId);
      if (!found) return;
      const restored: ProjectData = {
        ...cloneProject(found.snapshot as ProjectData),
        versions: current.versions,
        updatedAt: new Date().toISOString(),
      };
      saveCurrentProject(restored);
      set({
        project: restored,
        past: [...get().past, current].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        activeModal: null,
      });
      get().showToast(`Đã khôi phục "${found.label}"`, 'success');
    },

    deleteProjectVersion: (versionId) => {
      applyMutation((draft) => {
        draft.versions = (draft.versions ?? []).filter((v) => v.id !== versionId);
      }, false);
      get().showToast('Đã xóa phiên bản đã lưu', 'info');
    },

    updateCostSettings: (patch) => {
      applyMutation((draft) => {
        draft.costSettings = { ...draft.costSettings, ...patch };
      }, false);
    },

    setCostTier: (tier) => {
      const cfg = COST_TIERS.find((t) => t.id === tier) ?? COST_TIERS[1];
      applyMutation((draft) => {
        draft.costSettings = {
          tier,
          roughUnitPrice: cfg.roughUnitPrice,
          finishingUnitPrice: cfg.finishingUnitPrice,
        };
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
        exteriorColor: get().project.specs.exteriorWallColor || DEFAULT_EXTERIOR_COLOR,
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
        functionType: 'bedroom',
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
              exteriorColor: draft.specs.exteriorWallColor,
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
        'door-single': { width: 0.9, height: 2.15, sillHeight: 0 },
        'door-double': { width: 1.5, height: 2.3, sillHeight: 0 },
        'door-glass-wood': { width: 1.1, height: 2.25, sillHeight: 0 },
        'door-steel': { width: 1.0, height: 2.2, sillHeight: 0 },
        'door-sliding': { width: 2.0, height: 2.25, sillHeight: 0 },
        'door-arch': { width: 1.4, height: 2.35, sillHeight: 0 },
        'window-standard': { width: 1.35, height: 1.35, sillHeight: 0.9 },
        'window-wide': { width: 2.1, height: 1.5, sillHeight: 0.8 },
        'window-arch': { width: 1.3, height: 1.55, sillHeight: 0.85 },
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

    addFurniture: (catalogType, x, y, variantColors) => {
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
        color: variantColors?.color ?? cat.defaultColor,
        secondaryColor: variantColors?.secondaryColor ?? cat.secondaryColor,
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
        x: Number((source.x + 0.45).toFixed(2)),
        y: Number((source.y + 0.45).toFixed(2)),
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

    createFromSpecs: async (name, specs, uid) => {
      const next = generateHouseFromSpecs(name, specs);
      const current = get().project;
      saveCurrentProject(next);
      set({
        project: next,
        past: [...get().past, current].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        activeModal: null,
        viewMode: '3d',
        showRoof: true,
        transparentWalls: false,
        cameraPreset: 'overview',
        cameraTrigger: get().cameraTrigger + 1,
      });
      get().showToast(`Đã tạo phối cảnh 3D cho "${next.name}"`, 'success');
      if (uid) {
        try {
          await saveCloudProject(uid, next);
          await get().syncCloudProjects(uid);
        } catch {
          // Keep local copy even if cloud save fails
        }
      } else {
        set({ savedProjects: upsertLocalProject(next) });
      }
    },

    loadTemplate: (templateId, customName) => {
      const tpl = HOUSE_TEMPLATES.find((t) => t.id === templateId);
      if (!tpl) return;
      const next = tpl.create(customName?.trim() || tpl.name);
      const current = get().project;
      saveCurrentProject(next);
      set({
        project: next,
        past: [...get().past, current].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        activeModal: null,
        showRoof: true,
        transparentWalls: false,
        cameraPreset: 'overview',
        cameraTrigger: get().cameraTrigger + 1,
      });
      get().showToast(`Đã tạo dự án từ mẫu "${tpl.name}" — bạn có thể chỉnh sửa tự do`, 'success');
    },

    newEmptyProject: (name) => {
      const next = createEmptyProject(name.trim() || 'Thiết kế nhà mới');
      const current = get().project;
      saveCurrentProject(next);
      set({
        project: next,
        past: [...get().past, current].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        activeModal: null,
        viewMode: '2d',
        activeTool: 'room',
      });
      get().showToast(`Đã tạo bản vẽ trống "${next.name}"`, 'info');
    },

    saveToLibrary: async (uid) => {
      const thumb = captureCurrentThumbnail();
      const updatedProject: ProjectData = {
        ...get().project,
        thumbnail: thumb || get().project.thumbnail,
        updatedAt: new Date().toISOString(),
      };
      saveCurrentProject(updatedProject);
      set({ project: updatedProject });

      const localList = upsertLocalProject(updatedProject);
      if (uid) {
        set({ cloudSyncing: true });
        try {
          await saveCloudProject(uid, updatedProject);
          const cloudList = await listCloudProjects(uid);
          const merged = [
            ...cloudList,
            ...localList.filter((l) => !cloudList.some((c) => c.id === l.id)),
          ];
          set({ savedProjects: merged, cloudSyncing: false });
          get().showToast(`Đã lưu "${updatedProject.name}" lên đám mây`, 'success');
          return;
        } catch {
          set({ savedProjects: localList, cloudSyncing: false });
          get().showToast(`Đã lưu cục bộ (chưa đồng bộ được cloud)`, 'info');
          return;
        }
      }
      set({ savedProjects: localList });
      get().showToast(`Đã lưu "${updatedProject.name}" vào Dự án của tôi`, 'success');
    },

    syncCloudProjects: async (uid) => {
      const localList = loadSavedProjects();
      if (!uid) {
        set({ savedProjects: localList, cloudSyncing: false });
        return;
      }
      set({ cloudSyncing: true });
      try {
        const cloudList = await listCloudProjects(uid);
        const merged = [
          ...cloudList,
          ...localList.filter((l) => !cloudList.some((c) => c.id === l.id)),
        ];
        set({ savedProjects: merged, cloudSyncing: false });
      } catch {
        set({ savedProjects: localList, cloudSyncing: false });
      }
    },

    loadFromLibrary: (id) => {
      const entry = get().savedProjects.find((p) => p.id === id);
      if (!entry) return;
      const next = normalizeProjectData(cloneProject(entry.data));
      saveCurrentProject(next);
      set({
        project: next,
        past: [...get().past, get().project].slice(-MAX_HISTORY),
        future: [],
        selection: null,
        activeModal: null,
        cameraTrigger: get().cameraTrigger + 1,
      });
      get().showToast(`Đã mở dự án "${next.name}"`, 'success');
    },

    renameSavedProject: async (id, newName, uid) => {
      const trimmed = newName.trim();
      if (!trimmed) return;
      const entry = get().savedProjects.find((p) => p.id === id);
      if (!entry) return;
      const updatedData: ProjectData = {
        ...entry.data,
        name: trimmed,
        updatedAt: new Date().toISOString(),
      };
      if (get().project.id === id) {
        saveCurrentProject(updatedData);
        set({ project: updatedData });
      }
      if (entry.source === 'cloud' && uid) {
        await saveCloudProject(uid, updatedData);
        await get().syncCloudProjects(uid);
      } else {
        set({ savedProjects: upsertLocalProject(updatedData) });
      }
      get().showToast(`Đã đổi tên thành "${trimmed}"`, 'success');
    },

    duplicateSavedProject: async (id, uid) => {
      const entry = get().savedProjects.find((p) => p.id === id);
      if (!entry) return;
      const copy: ProjectData = {
        ...cloneProject(entry.data),
        id: createId('proj'),
        name: `${entry.name} (Bản sao)`,
        updatedAt: new Date().toISOString(),
      };
      if (uid) {
        try {
          await saveCloudProject(uid, copy);
          await get().syncCloudProjects(uid);
          get().showToast(`Đã nhân bản "${entry.name}"`, 'success');
          return;
        } catch {
          // fallback local
        }
      }
      set({ savedProjects: upsertLocalProject(copy) });
      get().showToast(`Đã nhân bản "${entry.name}"`, 'success');
    },

    removeFromLibrary: async (id, uid) => {
      const entry = get().savedProjects.find((p) => p.id === id);
      if (entry?.source === 'cloud' && uid) {
        try {
          await deleteCloudProject(uid, id);
        } catch {
          // ignore
        }
      }
      deleteLocalProject(id);
      set((s) => ({ savedProjects: s.savedProjects.filter((p) => p.id !== id) }));
      get().showToast('Đã xóa dự án', 'info');
    },

    importProject: (data) => {
      const next = normalizeProjectData(cloneProject(data));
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
