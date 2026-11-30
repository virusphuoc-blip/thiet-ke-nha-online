import type { ProjectData, SavedProjectEntry } from '../types/floorplan';
import { totalFloorArea } from './geometry';
import { createDefaultCostSettings, createDefaultSpecs } from './houseGenerator';

const CURRENT_PROJECT_KEY = 'tkn_v3_current_project';
const SAVED_PROJECTS_KEY = 'tkn_v3_saved_projects';

export function normalizeProjectData(raw: ProjectData): ProjectData {
  const roomsArea = Number(totalFloorArea(raw.rooms).toFixed(1));
  return {
    ...raw,
    specs: raw.specs
      ? createDefaultSpecs(raw.specs)
      : createDefaultSpecs({
          buildingArea: Math.max(40, roomsArea || 78),
          floors: 1,
          totalFloorArea: Math.max(40, roomsArea || 78),
        }),
    costSettings: raw.costSettings ?? createDefaultCostSettings('standard'),
  };
}

export function isValidProjectData(value: unknown): value is ProjectData {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    Array.isArray(obj.walls) &&
    Array.isArray(obj.openings) &&
    Array.isArray(obj.rooms) &&
    Array.isArray(obj.furniture)
  );
}

export function loadCurrentProject(): ProjectData | null {
  try {
    const raw = localStorage.getItem(CURRENT_PROJECT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidProjectData(parsed) ? normalizeProjectData(parsed) : null;
  } catch {
    return null;
  }
}

export function saveCurrentProject(project: ProjectData): void {
  try {
    localStorage.setItem(CURRENT_PROJECT_KEY, JSON.stringify(project));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedProjects(): SavedProjectEntry[] {
  try {
    const raw = localStorage.getItem(SAVED_PROJECTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is SavedProjectEntry =>
          Boolean(
            entry &&
              typeof entry === 'object' &&
              isValidProjectData((entry as SavedProjectEntry).data),
          ),
      )
      .map((entry) => {
        const normalized = normalizeProjectData(entry.data);
        return {
          ...entry,
          floors: entry.floors ?? normalized.specs.floors,
          style: entry.style ?? normalized.specs.style,
          source: 'local',
          data: normalized,
        };
      });
  } catch {
    return [];
  }
}

export function upsertLocalProject(project: ProjectData): SavedProjectEntry[] {
  const existing = loadSavedProjects();
  const normalized = normalizeProjectData(project);
  const now = new Date().toISOString();
  const entry: SavedProjectEntry = {
    id: normalized.id,
    name: normalized.name,
    updatedAt: now,
    roomCount: normalized.rooms.length,
    furnitureCount: normalized.furniture.length,
    totalArea: Number(
      (normalized.specs.totalFloorArea || totalFloorArea(normalized.rooms)).toFixed(1),
    ),
    floors: normalized.specs.floors,
    style: normalized.specs.style,
    thumbnail: normalized.thumbnail,
    source: 'local',
    data: { ...normalized, updatedAt: now },
  };
  const next = [entry, ...existing.filter((item) => item.id !== normalized.id)];
  try {
    localStorage.setItem(SAVED_PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function deleteLocalProject(id: string): SavedProjectEntry[] {
  const existing = loadSavedProjects();
  const next = existing.filter((item) => item.id !== id);
  try {
    localStorage.setItem(SAVED_PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function exportProjectJson(project: ProjectData): void {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName =
    project.name.replace(/[^a-zA-Z0-9\u00C0-\u1EF9-_ ]/g, '').trim() || 'thiet-ke-nha';
  a.href = url;
  a.download = `${safeName}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
