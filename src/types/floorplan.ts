import type { FloorMaterialOption } from '../constants/app';

export interface Point2D {
  x: number;
  y: number;
}

export type OpeningType =
  | 'door-single'
  | 'door-double'
  | 'door-sliding'
  | 'window-standard'
  | 'window-wide';

export interface Opening {
  id: string;
  wallId: string;
  type: OpeningType;
  /** Normalized offset along wall from start (0 to 1) */
  position: number;
  /** Width in meters */
  width: number;
  /** Height in meters */
  height: number;
  /** Elevation from floor in meters (0 for doors, ~0.9 for windows) */
  sillHeight: number;
  /** Swing side flip for doors */
  flip?: boolean;
}

export interface Wall {
  id: string;
  start: Point2D;
  end: Point2D;
  thickness: number;
  height: number;
  color: string;
}

export type FloorMaterialId = FloorMaterialOption['id'];

export interface Room {
  id: string;
  name: string;
  points: Point2D[];
  floorMaterial: FloorMaterialId;
}

export type FurnitureCategory =
  | 'bedroom'
  | 'living'
  | 'dining'
  | 'kitchen'
  | 'bathroom'
  | 'office';

export interface FurnitureCatalogItem {
  type: string;
  name: string;
  category: FurnitureCategory;
  width: number;
  depth: number;
  height: number;
  defaultColor: string;
  secondaryColor?: string;
  description: string;
}

export interface FurnitureItem {
  id: string;
  type: string;
  name: string;
  category: FurnitureCategory;
  x: number;
  y: number;
  width: number;
  depth: number;
  height: number;
  /** Rotation in degrees (0-360) */
  rotation: number;
  color: string;
  secondaryColor?: string;
}

export interface ProjectData {
  id: string;
  name: string;
  updatedAt: string;
  walls: Wall[];
  openings: Opening[];
  rooms: Room[];
  furniture: FurnitureItem[];
}

export interface SavedProjectEntry {
  id: string;
  name: string;
  updatedAt: string;
  roomCount: number;
  furnitureCount: number;
  totalArea: number;
  data: ProjectData;
}

export type ToolType =
  | 'select'
  | 'wall'
  | 'room'
  | 'door'
  | 'window'
  | 'measure'
  | 'pan';

export type ViewMode = '2d' | '3d' | 'split';

export type CameraPreset = 'overview' | 'isometric' | 'top' | 'front' | 'interior';

export type LightingMood = 'day' | 'sunset' | 'evening';

export type SelectionType = 'wall' | 'opening' | 'room' | 'furniture';

export interface Selection {
  type: SelectionType;
  id: string;
}

export interface Measurement {
  start: Point2D;
  end: Point2D;
}
