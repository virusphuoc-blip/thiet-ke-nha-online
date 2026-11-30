export const APP_VERSION = '3.0.0';
export const COPYRIGHT_TEXT = '© 2026 VH Phước. Mọi nội dung thuộc về VH Phước.';

export const DEFAULT_WALL_HEIGHT = 2.9;
export const DEFAULT_WALL_THICKNESS = 0.18;
export const DEFAULT_WALL_COLOR = '#f2efe9';
export const DEFAULT_EXTERIOR_COLOR = '#eae5dc';

export interface FloorMaterialOption {
  id:
    | 'wood-oak'
    | 'wood-walnut'
    | 'tile-white'
    | 'tile-concrete'
    | 'tile-marble'
    | 'carpet-grey'
    | 'grass'
    | 'stone-paver';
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
    name: 'Gỗ sồi tự nhiên',
    previewColor: '#cfa677',
    accentColor: '#b08452',
    roughness: 0.58,
    metalness: 0.03,
    tileScale: 1.4,
  },
  {
    id: 'wood-walnut',
    name: 'Gỗ óc chó trầm',
    previewColor: '#6d4a31',
    accentColor: '#4c321e',
    roughness: 0.52,
    metalness: 0.04,
    tileScale: 1.4,
  },
  {
    id: 'tile-marble',
    name: 'Đá Marble Ý vân mây',
    previewColor: '#ebe8e2',
    accentColor: '#c9c4ba',
    roughness: 0.22,
    metalness: 0.08,
    tileScale: 1.6,
  },
  {
    id: 'tile-white',
    name: 'Gạch men Porcelain sáng',
    previewColor: '#eef0f2',
    accentColor: '#d3d9df',
    roughness: 0.3,
    metalness: 0.05,
    tileScale: 1.2,
  },
  {
    id: 'tile-concrete',
    name: 'Gạch bê tông mờ hiện đại',
    previewColor: '#b4bac2',
    accentColor: '#9199a3',
    roughness: 0.62,
    metalness: 0.03,
    tileScale: 1.2,
  },
  {
    id: 'carpet-grey',
    name: 'Thảm dệt len xám',
    previewColor: '#c4c8ce',
    accentColor: '#a8adb5',
    roughness: 0.94,
    metalness: 0,
    tileScale: 0.9,
  },
  {
    id: 'stone-paver',
    name: 'Đá lát sân granite',
    previewColor: '#9ca3af',
    accentColor: '#6b7280',
    roughness: 0.78,
    metalness: 0.02,
    tileScale: 1.3,
  },
  {
    id: 'grass',
    name: 'Thảm cỏ sân vườn',
    previewColor: '#6c9855',
    accentColor: '#527c3d',
    roughness: 0.95,
    metalness: 0,
    tileScale: 1.8,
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

export const ROOF_STYLES = [
  { id: 'flat', name: 'Mái bằng hiện đại', desc: 'Tối giản, có ban công & sân thượng' },
  { id: 'thai', name: 'Mái Thái chữ A', desc: 'Độ dốc cao, thoát nước nhanh, sang trọng' },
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
] as const;

export const GATE_COLORS = [
  { name: 'Đen nhám tĩnh điện', hex: '#232830' },
  { name: 'Đồng giả cổ', hex: '#7a5c38' },
  { name: 'Xám Xingfa', hex: '#4b5563' },
  { name: 'Gỗ Teak ấm', hex: '#9b6b43' },
  { name: 'Trắng kem', hex: '#e5e7eb' },
  { name: 'Inox bạc', hex: '#cbd5e1' },
];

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
  { id: 'kitchen', name: 'Bếp & Phòng ăn', defaultFloor: 'tile-white' },
  { id: 'bathroom', name: 'Phòng tắm / WC', defaultFloor: 'tile-concrete' },
  { id: 'office', name: 'Phòng làm việc', defaultFloor: 'wood-walnut' },
  { id: 'balcony', name: 'Ban công / Sân hiên', defaultFloor: 'stone-paver' },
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

/** Default 2026 Vietnam construction unit prices (VNĐ / m²) */
export const COST_TIERS = {
  economy: {
    label: 'Tiết kiệm',
    roughUnitPrice: 3_400_000,
    finishingUnitPrice: 2_100_000,
    desc: 'Vật liệu tiêu chuẩn phổ thông, tối ưu ngân sách',
  },
  standard: {
    label: 'Trung bình',
    roughUnitPrice: 3_900_000,
    finishingUnitPrice: 3_100_000,
    desc: 'Vật liệu khá — tốt, cân bằng thẩm mỹ & độ bền',
  },
  premium: {
    label: 'Cao cấp',
    roughUnitPrice: 4_600_000,
    finishingUnitPrice: 4_800_000,
    desc: 'Vật liệu nhập khẩu, đá tự nhiên, thiết bị cao cấp',
  },
} as const;
