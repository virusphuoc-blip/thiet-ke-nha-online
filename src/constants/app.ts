export const APP_VERSION = '4.0.0';
export const COPYRIGHT_TEXT = '© 2026 VH Phước. Mọi nội dung thuộc về VH Phước.';
export const ASSET_CREDITS_TEXT =
  'Tài sản 3D glTF, HDRI bầu trời & PBR texture ảnh thật bản quyền CC0 từ Poly Haven (polyhaven.com).';

export const DEFAULT_WALL_HEIGHT = 2.9;
export const DEFAULT_WALL_THICKNESS = 0.18;
export const DEFAULT_WALL_COLOR = '#f2efe9';
export const DEFAULT_EXTERIOR_COLOR = '#eae5dc';

export type FloorMaterialGroup = 'tile' | 'wood' | 'other' | 'outdoor';
export type FloorTileSize = '60x60' | '80x80' | '30x60';
export type FloorLayPattern = 'straight' | 'herringbone' | 'staggered';

export const FLOOR_MATERIAL_GROUPS: Array<{ id: FloorMaterialGroup; name: string }> = [
  { id: 'tile', name: 'Gạch men' },
  { id: 'wood', name: 'Sàn gỗ' },
  { id: 'other', name: 'Đá & Khác' },
  { id: 'outdoor', name: 'Sân ngoài trời' },
];

export const FLOOR_TILE_SIZES: Array<{ id: FloorTileSize; label: string; repeatFactor: number }> = [
  { id: '60x60', label: '60×60 cm', repeatFactor: 1.0 },
  { id: '80x80', label: '80×80 cm', repeatFactor: 0.75 },
  { id: '30x60', label: '30×60 cm', repeatFactor: 1.35 },
];

export const FLOOR_LAY_PATTERNS: Array<{ id: FloorLayPattern; label: string }> = [
  { id: 'straight', label: 'Lát thẳng' },
  { id: 'herringbone', label: 'Xương cá (Herringbone)' },
  { id: 'staggered', label: 'Lát so le' },
];

export interface FloorMaterialOption {
  id:
    | 'tile-white'
    | 'tile-glossy'
    | 'tile-matte'
    | 'tile-marble'
    | 'tile-natural-stone'
    | 'tile-wood-look'
    | 'tile-pattern'
    | 'tile-antislip'
    | 'tile-concrete'
    | 'wood-oak'
    | 'wood-walnut'
    | 'wood-teak'
    | 'wood-grey-oak'
    | 'wood-dark'
    | 'wood-herringbone'
    | 'stone-marble-real'
    | 'stone-granite'
    | 'stone-natural'
    | 'terrazzo'
    | 'polished-concrete'
    | 'vinyl-wood'
    | 'carpet-grey'
    | 'outdoor-tile'
    | 'stone-paver'
    | 'grass'
    | 'outdoor-decking';
  group: FloorMaterialGroup;
  name: string;
  textureKey: string;
  previewColor: string;
  accentColor: string;
  roughness: number;
  metalness: number;
  tileScale: number;
  pricePerM2: number;
}

export const FLOOR_MATERIALS: FloorMaterialOption[] = [
  // === NHÓM GẠCH MEN ===
  {
    id: 'tile-glossy',
    group: 'tile',
    name: 'Gạch bóng kính cao cấp',
    textureKey: 'tile-ceramic',
    previewColor: '#f3f4f6',
    accentColor: '#d1d5db',
    roughness: 0.14,
    metalness: 0.08,
    tileScale: 1.2,
    pricePerM2: 420_000,
  },
  {
    id: 'tile-white',
    group: 'tile',
    name: 'Gạch men Porcelain sáng',
    textureKey: 'tile-ceramic',
    previewColor: '#eef0f2',
    accentColor: '#cbd5e1',
    roughness: 0.28,
    metalness: 0.04,
    tileScale: 1.2,
    pricePerM2: 360_000,
  },
  {
    id: 'tile-matte',
    group: 'tile',
    name: 'Gạch men mờ (Matte)',
    textureKey: 'tile-ceramic',
    previewColor: '#e2e0db',
    accentColor: '#c2bfb8',
    roughness: 0.62,
    metalness: 0.02,
    tileScale: 1.2,
    pricePerM2: 380_000,
  },
  {
    id: 'tile-marble',
    group: 'tile',
    name: 'Gạch vân đá Marble Ý',
    textureKey: 'tile-marble',
    previewColor: '#f1eee8',
    accentColor: '#c9c4ba',
    roughness: 0.18,
    metalness: 0.08,
    tileScale: 1.4,
    pricePerM2: 520_000,
  },
  {
    id: 'tile-natural-stone',
    group: 'tile',
    name: 'Gạch vân đá tự nhiên',
    textureKey: 'tile-granite',
    previewColor: '#c6c4be',
    accentColor: '#9ca3af',
    roughness: 0.48,
    metalness: 0.04,
    tileScale: 1.2,
    pricePerM2: 450_000,
  },
  {
    id: 'tile-wood-look',
    group: 'tile',
    name: 'Gạch giả gỗ chống ẩm',
    textureKey: 'wood-oak',
    previewColor: '#caa37a',
    accentColor: '#9c754d',
    roughness: 0.42,
    metalness: 0.03,
    tileScale: 1.3,
    pricePerM2: 390_000,
  },
  {
    id: 'tile-pattern',
    group: 'tile',
    name: 'Gạch bông / họa tiết cổ điển',
    textureKey: 'tile-pattern',
    previewColor: '#d9d4c7',
    accentColor: '#8d7b68',
    roughness: 0.46,
    metalness: 0.03,
    tileScale: 1.5,
    pricePerM2: 490_000,
  },
  {
    id: 'tile-antislip',
    group: 'tile',
    name: 'Gạch chống trơn (WC / sân ướt)',
    textureKey: 'tile-concrete',
    previewColor: '#a8b0b8',
    accentColor: '#7b848e',
    roughness: 0.78,
    metalness: 0.02,
    tileScale: 1.4,
    pricePerM2: 340_000,
  },
  {
    id: 'tile-concrete',
    group: 'tile',
    name: 'Gạch bê tông mờ hiện đại',
    textureKey: 'tile-concrete',
    previewColor: '#b4bac2',
    accentColor: '#9199a3',
    roughness: 0.62,
    metalness: 0.03,
    tileScale: 1.2,
    pricePerM2: 370_000,
  },

  // === NHÓM SÀN GỖ ===
  {
    id: 'wood-oak',
    group: 'wood',
    name: 'Gỗ sồi sáng tự nhiên',
    textureKey: 'wood-oak',
    previewColor: '#d2aa7d',
    accentColor: '#b08452',
    roughness: 0.52,
    metalness: 0.03,
    tileScale: 1.3,
    pricePerM2: 580_000,
  },
  {
    id: 'wood-walnut',
    group: 'wood',
    name: 'Gỗ óc chó trầm ấm',
    textureKey: 'wood-walnut',
    previewColor: '#7a5236',
    accentColor: '#4c321e',
    roughness: 0.46,
    metalness: 0.04,
    tileScale: 1.3,
    pricePerM2: 750_000,
  },
  {
    id: 'wood-teak',
    group: 'wood',
    name: 'Gỗ tếch (Teak) vàng mật',
    textureKey: 'wood-oak',
    previewColor: '#b87d44',
    accentColor: '#8c5a2b',
    roughness: 0.48,
    metalness: 0.04,
    tileScale: 1.3,
    pricePerM2: 890_000,
  },
  {
    id: 'wood-grey-oak',
    group: 'wood',
    name: 'Gỗ sồi xám Bắc Âu',
    textureKey: 'wood-oak',
    previewColor: '#b2aba1',
    accentColor: '#8b857c',
    roughness: 0.56,
    metalness: 0.02,
    tileScale: 1.3,
    pricePerM2: 620_000,
  },
  {
    id: 'wood-dark',
    group: 'wood',
    name: 'Gỗ tối màu sang trọng',
    textureKey: 'wood-walnut',
    previewColor: '#4a3527',
    accentColor: '#2f2017',
    roughness: 0.44,
    metalness: 0.05,
    tileScale: 1.3,
    pricePerM2: 820_000,
  },
  {
    id: 'wood-herringbone',
    group: 'wood',
    name: 'Gỗ lát xương cá (Herringbone)',
    textureKey: 'wood-herringbone',
    previewColor: '#c39563',
    accentColor: '#8d6338',
    roughness: 0.46,
    metalness: 0.04,
    tileScale: 1.5,
    pricePerM2: 920_000,
  },

  // === NHÓM ĐÁ & VẬT LIỆU KHÁC ===
  {
    id: 'stone-marble-real',
    group: 'other',
    name: 'Đá Marble tự nhiên cao cấp',
    textureKey: 'tile-marble',
    previewColor: '#f6f3ed',
    accentColor: '#c4beb3',
    roughness: 0.14,
    metalness: 0.1,
    tileScale: 1.2,
    pricePerM2: 1_650_000,
  },
  {
    id: 'stone-granite',
    group: 'other',
    name: 'Đá Granite bóng bền',
    textureKey: 'tile-granite',
    previewColor: '#9a9da3',
    accentColor: '#6b7078',
    roughness: 0.22,
    metalness: 0.09,
    tileScale: 1.2,
    pricePerM2: 1_250_000,
  },
  {
    id: 'stone-natural',
    group: 'other',
    name: 'Đá tự nhiên ốp lát thô',
    textureKey: 'wall-stone',
    previewColor: '#b5afa4',
    accentColor: '#827c71',
    roughness: 0.72,
    metalness: 0.02,
    tileScale: 1.4,
    pricePerM2: 980_000,
  },
  {
    id: 'terrazzo',
    group: 'other',
    name: 'Sàn đá mài Terrazzo',
    textureKey: 'tile-terrazzo',
    previewColor: '#e4dfd7',
    accentColor: '#a8a29e',
    roughness: 0.34,
    metalness: 0.05,
    tileScale: 1.4,
    pricePerM2: 780_000,
  },
  {
    id: 'polished-concrete',
    group: 'other',
    name: 'Sàn bê tông mài hiện đại',
    textureKey: 'tile-concrete',
    previewColor: '#9ca3af',
    accentColor: '#6b7280',
    roughness: 0.36,
    metalness: 0.06,
    tileScale: 1.0,
    pricePerM2: 520_000,
  },
  {
    id: 'vinyl-wood',
    group: 'other',
    name: 'Sàn nhựa giả gỗ SPC',
    textureKey: 'wood-oak',
    previewColor: '#c9a986',
    accentColor: '#9e7d5a',
    roughness: 0.48,
    metalness: 0.02,
    tileScale: 1.35,
    pricePerM2: 320_000,
  },
  {
    id: 'carpet-grey',
    group: 'other',
    name: 'Thảm dệt len cao cấp',
    textureKey: 'fabric',
    previewColor: '#c4c8ce',
    accentColor: '#9da3ad',
    roughness: 0.94,
    metalness: 0,
    tileScale: 1.8,
    pricePerM2: 460_000,
  },

  // === NHÓM SÂN NGOÀI TRỜI ===
  {
    id: 'outdoor-tile',
    group: 'outdoor',
    name: 'Gạch lát sân chống rêu',
    textureKey: 'tile-pattern',
    previewColor: '#b7aea2',
    accentColor: '#8b8175',
    roughness: 0.76,
    metalness: 0.02,
    tileScale: 1.5,
    pricePerM2: 350_000,
  },
  {
    id: 'stone-paver',
    group: 'outdoor',
    name: 'Đá lát sân Granite / Bazan',
    textureKey: 'stone-paver',
    previewColor: '#9ca3af',
    accentColor: '#6b7280',
    roughness: 0.78,
    metalness: 0.02,
    tileScale: 1.4,
    pricePerM2: 480_000,
  },
  {
    id: 'grass',
    group: 'outdoor',
    name: 'Thảm cỏ sân vườn tự nhiên',
    textureKey: 'grass',
    previewColor: '#6c9855',
    accentColor: '#4c7538',
    roughness: 0.95,
    metalness: 0,
    tileScale: 1.8,
    pricePerM2: 180_000,
  },
  {
    id: 'outdoor-decking',
    group: 'outdoor',
    name: 'Sàn gỗ ngoài trời (Decking)',
    textureKey: 'wood-decking',
    previewColor: '#966844',
    accentColor: '#694429',
    roughness: 0.64,
    metalness: 0.02,
    tileScale: 1.5,
    pricePerM2: 850_000,
  },
];

/** 24 architectural exterior/interior paint colors (Dulux / Jotun / Nippon inspired) */
export const WALL_COLOR_SWATCHES = [
  { name: 'Trắng sứ', hex: '#f8fafc' },
  { name: 'Trắng kem ấm', hex: '#f2efe9' },
  { name: 'Kem vani', hex: '#efe6d5' },
  { name: 'Be cát sáng', hex: '#e5d9c5' },
  { name: 'Trắng ngà', hex: '#eae5dc' },
  { name: 'Ghi sáng', hex: '#e2e6ea' },
  { name: 'Xám xi măng nhạt', hex: '#cfd5dc' },
  { name: 'Xám trung tính', hex: '#aeb6bf' },
  { name: 'Xám lông chuột', hex: '#8b949e' },
  { name: 'Xám than kiến trúc', hex: '#525b66' },
  { name: 'Nâu greige', hex: '#c8bfb3' },
  { name: 'Nâu cà phê sữa', hex: '#b5a392' },
  { name: 'Nâu đất ấm', hex: '#8f7764' },
  { name: 'Vàng kem cổ điển', hex: '#ebdcb9' },
  { name: 'Vàng mật ong nhạt', hex: '#dfc593' },
  { name: 'Cam đất Terracotta', hex: '#c98a6b' },
  { name: 'Hồng phấn gạch', hex: '#e3cbc7' },
  { name: 'Xanh bạc hà nhạt', hex: '#d7e5df' },
  { name: 'Xanh lá xô thơm', hex: '#b6c7b8' },
  { name: 'Xanh rêu trầm', hex: '#6c7f6e' },
  { name: 'Xanh dương pastel', hex: '#d5e1ea' },
  { name: 'Xanh ghi Bắc Âu', hex: '#9ab0c1' },
  { name: 'Xanh cổ vịt trầm', hex: '#4f6d7a' },
  { name: 'Xanh navy kiến trúc', hex: '#34495e' },
];

export const FURNITURE_COLOR_SWATCHES = [
  '#c89d6c',
  '#7b5438',
  '#4a3525',
  '#e8e4dc',
  '#b8bec6',
  '#525b66',
  '#1f2937',
  '#3b5575',
  '#4f6f64',
  '#9c5a44',
  '#d2c3ae',
  '#ffffff',
];

export const CAR_COLOR_SWATCHES = [
  { name: 'Trắng ngọc trai', hex: '#f1f5f9' },
  { name: 'Đen ánh kim', hex: '#181c24' },
  { name: 'Bạc Titan', hex: '#94a3b8' },
  { name: 'Xám chì', hex: '#475569' },
  { name: 'Đỏ Ruby', hex: '#991b1b' },
  { name: 'Xanh Navy', hex: '#1e3a5f' },
  { name: 'Xanh rêu quân đội', hex: '#365314' },
  { name: 'Nâu đồng', hex: '#78350f' },
];

export const ROOF_STYLES = [
  { id: 'flat', name: 'Mái bằng hiện đại', desc: 'Tối giản, có ban công & sân thượng' },
  { id: 'thai', name: 'Mái Thái chữ A', desc: 'Độ dốc chuẩn, ngói xếp lớp, thoát nước nhanh' },
  { id: 'japanese', name: 'Mái Nhật thanh lịch', desc: 'Độ dốc nhẹ 4 chiều, đua mái rộng hài hòa' },
  { id: 'shed', name: 'Mái lệch phá cách', desc: 'Kiến trúc hiện đại, lấy sáng tự nhiên' },
  { id: 'mansard', name: 'Mái Mansard tân cổ điển', desc: 'Hình thang uy nghi kèm cửa sổ áp mái' },
  { id: 'metal', name: 'Mái tôn cách nhiệt', desc: 'Nhẹ, tiết kiệm chi phí, thi công nhanh' },
] as const;

export const ROOF_COLORS = [
  { name: 'Xám đá phiến', hex: '#3e4650' },
  { name: 'Xanh than Nhật', hex: '#2f4156' },
  { name: 'Đỏ ngói truyền thống', hex: '#8f3f32' },
  { name: 'Nâu socola', hex: '#543c2e' },
  { name: 'Xanh rêu cổ điển', hex: '#3e5245' },
  { name: 'Ghi bê tông sáng', hex: '#7c848d' },
];

export const GATE_STYLES = [
  { id: 'art-iron', name: 'Cổng sắt mỹ thuật', desc: 'Hoa văn uốn lượn tinh tế, sơn tĩnh điện' },
  { id: 'inox', name: 'Cổng Inox 304', desc: 'Thanh ngang sáng bóng, bền bỉ chống gỉ' },
  { id: 'wood-slat', name: 'Cổng lam gỗ nhựa', desc: 'Khung thép đen kết hợp nan gỗ ấm áp' },
  { id: 'cast-aluminum', name: 'Cổng nhôm đúc hoàng gia', desc: 'Vòm đỉnh sang trọng mạ đồng giả cổ' },
  { id: 'sliding-modern', name: 'Cổng lùa ray trượt', desc: 'Tiết kiệm không gian sân, phong cách hiện đại' },
  { id: 'double-modern', name: 'Cổng 2 cánh tối giản', desc: 'Tấm CNC kết hợp thanh thoáng hiện đại' },
  { id: 'cnc-laser', name: 'Cổng CNC cắt laser', desc: 'Họa tiết lá trúc nghệ thuật ánh kim' },
  { id: 'villa-arched', name: 'Cổng vòm biệt thự', desc: 'Trụ đá lớn, đỉnh vòm sắt rèn sang trọng' },
] as const;

export const GATE_COLORS = [
  { name: 'Đen nhám tĩnh điện', hex: '#232830' },
  { name: 'Đồng giả cổ', hex: '#7a5c38' },
  { name: 'Xám Xingfa', hex: '#4b5563' },
  { name: 'Gỗ Teak ấm', hex: '#9b6b43' },
  { name: 'Trắng kem', hex: '#e5e7eb' },
  { name: 'Inox bạc', hex: '#cbd5e1' },
];

export const STAIR_TYPES = [
  { id: 'straight', name: 'Cầu thang thẳng', desc: 'Gọn gàng cho nhà phố' },
  { id: 'l-shape', name: 'Cầu thang chữ L', desc: 'Chiếu nghỉ rộng rãi, an toàn' },
  { id: 'spiral', name: 'Cầu thang xoắn ốc', desc: 'Điểm nhấn nghệ thuật tiết kiệm diện tích' },
] as const;

export const RAILING_STYLES = [
  { id: 'glass', name: 'Lan can kính cường lực' },
  { id: 'wood', name: 'Lan can gỗ tự nhiên' },
  { id: 'iron', name: 'Lan can sắt nghệ thuật' },
] as const;

export const CEILING_TYPES = [
  { id: 'gypsum', name: 'Trần thạch cao phẳng' },
  { id: 'coffered', name: 'Trần thạch cao giật cấp LED' },
  { id: 'wood', name: 'Trần lam gỗ ấm cúng' },
] as const;

export const HOUSE_STYLES = [
  { id: 'modern', name: 'Hiện đại', defaultRoof: 'flat', defaultWall: '#f0ede7', defaultGate: 'wood-slat' },
  { id: 'neoclassical', name: 'Tân cổ điển', defaultRoof: 'mansard', defaultWall: '#f4efe4', defaultGate: 'cast-aluminum' },
  { id: 'thai', name: 'Mái Thái', defaultRoof: 'thai', defaultWall: '#f2ece1', defaultGate: 'art-iron' },
  { id: 'japanese', name: 'Mái Nhật', defaultRoof: 'japanese', defaultWall: '#ece9e2', defaultGate: 'double-modern' },
  { id: 'garden', name: 'Nhà vườn', defaultRoof: 'japanese', defaultWall: '#efeae0', defaultGate: 'wood-slat' },
  { id: 'minimalist', name: 'Tối giản', defaultRoof: 'shed', defaultWall: '#f5f5f3', defaultGate: 'sliding-modern' },
] as const;

export const ROOM_FUNCTIONS = [
  { id: 'living', name: 'Phòng khách', defaultFloor: 'tile-marble' },
  { id: 'bedroom', name: 'Phòng ngủ', defaultFloor: 'wood-oak' },
  { id: 'kitchen', name: 'Bếp & Phòng ăn', defaultFloor: 'tile-glossy' },
  { id: 'bathroom', name: 'Phòng tắm / WC', defaultFloor: 'tile-antislip' },
  { id: 'office', name: 'Phòng làm việc', defaultFloor: 'wood-walnut' },
  { id: 'balcony', name: 'Ban công / Sân hiên', defaultFloor: 'outdoor-decking' },
  { id: 'garden', name: 'Sân vườn', defaultFloor: 'grass' },
  { id: 'hallway', name: 'Hành lang / Sảnh', defaultFloor: 'tile-marble' },
] as const;

export const ORIENTATIONS = [
  'Đông',
  'Tây',
  'Nam',
  'Bắc',
  'Đông Nam',
  'Đông Bắc',
  'Tây Nam',
  'Tây Bắc',
] as const;

export const COST_TIERS = [
  {
    id: 'economy',
    name: 'Tiết kiệm',
    roughUnitPrice: 3_800_000,
    finishingUnitPrice: 3_200_000,
    desc: 'Vật tư phổ thông chuẩn chất lượng',
  },
  {
    id: 'standard',
    name: 'Trung bình',
    roughUnitPrice: 4_500_000,
    finishingUnitPrice: 4_800_000,
    desc: 'Vật tư khá tốt, phổ biến 2026',
  },
  {
    id: 'premium',
    name: 'Cao cấp',
    roughUnitPrice: 5_400_000,
    finishingUnitPrice: 7_200_000,
    desc: 'Vật liệu cao cấp, kính lớn, đá tự nhiên',
  },
] as const;
