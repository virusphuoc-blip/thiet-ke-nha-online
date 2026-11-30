import type { ProjectData, SavedProjectEntry } from '../types/floorplan';
import { totalFloorArea } from './geometry';

const CURRENT_PROJECT_KEY = 'tkn_v2_current_project';
const SAVED_PROJECTS_KEY = 'tkn_v2_saved_projects';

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
    return isValidProjectData(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCurrentProject(project: ProjectData): void {
  try {
    localStorage.setItem(CURRENT_PROJECT_KEY, JSON.stringify(project));
  } catch {
    // Ignore quota errors silently
  }
}

export function loadSavedProjects(): SavedProjectEntry[] {
  try {
    const raw = localStorage.getItem(SAVED_PROJECTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is SavedProjectEntry =>
        Boolean(entry && typeof entry === 'object' && isValidProjectData((entry as SavedProjectEntry).data)),
    );
  } catch {
    return [];
  }
}

export function upsertSavedProject(project: ProjectData): SavedProjectEntry[] {
  const existing = loadSavedProjects();
  const entry: SavedProjectEntry = {
    id: project.id,
    name: project.name,
    updatedAt: new Date().toISOString(),
    roomCount: project.rooms.length,
    furnitureCount: project.furniture.length,
    totalArea: Number(totalFloorArea(project.rooms).toFixed(1)),
    data: { ...project, updatedAt: new Date().toISOString() },
  };
  const next = [entry, ...existing.filter((item) => item.id !== project.id)];
  try {
    localStorage.setItem(SAVED_PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return next;
}

export function deleteSavedProject(id: string): SavedProjectEntry[] {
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
  const safeName = project.name.replace(/[^a-zA-Z0-9\u00C0-\u1EF9-_ ]/g, '').trim() || 'thiet-ke-nha';
  a.href = url;
  a.download = `${safeName}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
