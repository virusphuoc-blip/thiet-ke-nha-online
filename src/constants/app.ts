export const APP_VERSION = '2.0.0';
export const COPYRIGHT_TEXT = '© 2026 VH Phước. Mọi nội dung thuộc về VH Phước.';

export const DEFAULT_WALL_HEIGHT = 2.8;
export const DEFAULT_WALL_THICKNESS = 0.16;
export const DEFAULT_WALL_COLOR = '#f1efe9';

export interface FloorMaterialOption {
  id:
    | 'wood-oak'
    | 'wood-walnut'
    | 'tile-white'
    | 'tile-concrete'
    | 'tile-marble'
    | 'carpet-grey'
    | 'grass';
  name: string;
  previewColor: string;
  accentColor: string;
  roughness: number;
  metalness: number;
  tileScale: number;
}

export const FLOOR_MATERIALS: FloorMaterialOption[] = [
  {
    id: 'wood-oak',
    name: 'Gỗ sồi sáng',
    previewColor: '#d4b083',
    accentColor: '#b98f5d',
    roughness: 0.65,
    metalness: 0.02,
    tileScale: 1.4,
  },
  {
    id: 'wood-walnut',
    name: 'Gỗ óc chó',
    previewColor: '#7b5438',
    accentColor: '#5c3c24',
    roughness: 0.6,
    metalness: 0.03,
    tileScale: 1.4,
  },
  {
    id: 'tile-white',
    name: 'Gạch men sáng',
    previewColor: '#eef0f2',
    accentColor: '#d5dbe0',
    roughness: 0.35,
    metalness: 0.05,
    tileScale: 1.2,
  },
  {
    id: 'tile-concrete',
    name: 'Gạch xám hiện đại',
    previewColor: '#b8bec5',
    accentColor: '#98a0a8',
    roughness: 0.55,
    metalness: 0.04,
    tileScale: 1.2,
  },
  {
    id: 'tile-marble',
    name: 'Đá cẩm thạch',
    previewColor: '#e7e4de',
    accentColor: '#c8c3ba',
    roughness: 0.25,
    metalness: 0.08,
    tileScale: 1.6,
  },
  {
    id: 'carpet-grey',
    name: 'Thảm dệt xám',
    previewColor: '#c9ccd1',
    accentColor: '#b0b4ba',
    roughness: 0.92,
    metalness: 0,
    tileScale: 0.9,
  },
  {
    id: 'grass',
    name: 'Thảm cỏ sân vườn',
    previewColor: '#7eb168',
    accentColor: '#63964d',
    roughness: 0.95,
    metalness: 0,
    tileScale: 1.8,
  },
];

export const WALL_COLOR_SWATCHES = [
  { name: 'Trắng kem', hex: '#f1efe9' },
  { name: 'Trắng tinh', hex: '#f8fafc' },
  { name: 'Xám sáng', hex: '#e2e8f0' },
  { name: 'Be ấm', hex: '#e8dccb' },
  { name: 'Xanh pastel', hex: '#d8e4e8' },
  { name: 'Xanh lá nhạt', hex: '#dce5dc' },
  { name: 'Hồng phấn', hex: '#ebdcdc' },
  { name: 'Xám đậm', hex: '#64748b' },
];

export const FURNITURE_COLOR_SWATCHES = [
  '#c89d6c', // Gỗ sồi
  '#6e472b', // Gỗ óc chó
  '#e2e8f0', // Kem sáng
  '#94a3b8', // Xám nhạt
  '#475569', // Xám than
  '#1e293b', // Đen nhám
  '#3b5b8a', // Xanh navy
  '#4a7c6f', // Xanh cổ vịt
  '#a65e46', // Cam đất
  '#b5838d', // Hồng đất
  '#d4c5b0', // Vải lanh be
  '#ffffff', // Trắng sứ
];
