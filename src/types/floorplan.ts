import type {
  FloorMaterialOption,
  GATE_STYLES,
  HOUSE_STYLES,
  ORIENTATIONS,
  ROOF_STYLES,
  ROOM_FUNCTIONS,
} from '../constants/app';

export interface Point2D {
  x: number;
  y: number;
}

export type OpeningType =
  | 'door-single'
  | 'door-double'
  | 'door-glass-wood'
  | 'door-steel'
  | 'door-sliding'
  | 'door-arch'
  | 'window-standard'
  | 'window-wide'
  | 'window-arch';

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
  /** Elevation from floor in meters (0 for doors, ~0.85 for windows) */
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
  /** Interior face paint color */
  color: string;
  /** Exterior face paint color (defaults to color if omitted) */
  exteriorColor?: string;
}

export type FloorMaterialId = FloorMaterialOption['id'];
export type RoofType = (typeof ROOF_STYLES)[number]['id'];
export type GateType = (typeof GATE_STYLES)[number]['id'];
export type HouseStyle = (typeof HOUSE_STYLES)[number]['id'];
export type RoomFunction = (typeof ROOM_FUNCTIONS)[number]['id'];
export type Orientation = (typeof ORIENTATIONS)[number];

export interface Room {
  id: string;
  name: string;
  functionType?: RoomFunction;
  points: Point2D[];
  floorMaterial: FloorMaterialId;
  /** Optional custom interior wall accent color for this room */
  wallColor?: string;
}

export type FurnitureCategory =
  | 'living'
  | 'bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'office'
  | 'outdoor';

export interface FurnitureVariant {
  label: string;
  color: string;
  secondaryColor: string;
}

export interface FurnitureCatalogItem {
  type: string;
  name: string;
  category: FurnitureCategory;
  width: number;
  depth: number;
  height: number;
  defaultColor: string;
  secondaryColor?: string;
  variants: FurnitureVariant[];
  estimatedPriceVnd: number;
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

export interface HouseSpecs {
  landWidth: number;
  landDepth: number;
  landArea: number;
  buildingArea: number;
  floors: number;
  totalFloorArea: number;
  bedrooms: number;
  bathrooms: number;
  style: HouseStyle;
  orientation: Orientation;
  exteriorWallColor: string;
  roofType: RoofType;
  roofColor: string;
  gateType: GateType;
  gateColor: string;
  hasFence: boolean;
  fenceColor: string;
}

export type CostTier = 'economy' | 'standard' | 'premium';

export interface CostSettings {
  tier: CostTier;
  roughUnitPrice: number;
  finishingUnitPrice: number;
}

export interface ProjectData {
  id: string;
  name: string;
  updatedAt: string;
  thumbnail?: string;
  specs: HouseSpecs;
  costSettings: CostSettings;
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
  floors: number;
  style: HouseStyle;
  thumbnail?: string;
  source: 'local' | 'cloud';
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
