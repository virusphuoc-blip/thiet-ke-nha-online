import { DEFAULT_WALL_COLOR, DEFAULT_WALL_HEIGHT, DEFAULT_WALL_THICKNESS } from '../constants/app';
import type { FurnitureItem, Opening, ProjectData, Room, Wall } from '../types/floorplan';
import { getCatalogItem } from './furnitureCatalog';

export interface HouseTemplate {
  id: string;
  name: string;
  subtitle: string;
  areaLabel: string;
  roomsSummary: string;
  create: () => ProjectData;
}

function makeWall(
  id: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = DEFAULT_WALL_COLOR,
): Wall {
  return {
    id,
    start: { x: x1, y: y1 },
    end: { x: x2, y: y2 },
    thickness: DEFAULT_WALL_THICKNESS,
    height: DEFAULT_WALL_HEIGHT,
    color,
  };
}

function makeFurn(
  id: string,
  type: string,
  x: number,
  y: number,
  rotation = 0,
  overrides?: Partial<FurnitureItem>,
): FurnitureItem {
  const item = getCatalogItem(type);
  if (!item) {
    throw new Error(`Unknown furniture type: ${type}`);
  }
  return {
    id,
    type: item.type,
    name: item.name,
    category: item.category,
    x,
    y,
    width: item.width,
    depth: item.depth,
    height: item.height,
    rotation,
    color: item.defaultColor,
    secondaryColor: item.secondaryColor,
    ...overrides,
  };
}

/** Template 1: Căn hộ 1 phòng ngủ (8m x 6m = 48 m²) */
function createOneBedroomApartment(): ProjectData {
  const walls: Wall[] = [
    // Outer perimeter (x: -4..4, y: -3..3)
    makeWall('w_top', -4, -3, 4, -3),
    makeWall('w_right', 4, -3, 4, 3),
    makeWall('w_bottom', 4, 3, -4, 3),
    makeWall('w_left', -4, 3, -4, -3),
    // Interior partitions: Living+Kitchen left (-4..0.5), Bedroom top-right (0.5..4, -3..0.8), Bath bottom-right (0.5..4, 0.8..3)
    makeWall('w_mid_v', 0.5, -3, 0.5, 3),
    makeWall('w_mid_h', 0.5, 0.8, 4, 0.8),
  ];

  const openings: Opening[] = [
    { id: 'op_main', wallId: 'w_bottom', type: 'door-single', position: 0.72, width: 0.95, height: 2.15, sillHeight: 0 },
    { id: 'op_win_liv', wallId: 'w_left', type: 'window-wide', position: 0.5, width: 2.0, height: 1.4, sillHeight: 0.9 },
    { id: 'op_win_bed', wallId: 'w_top', type: 'window-standard', position: 0.78, width: 1.4, height: 1.35, sillHeight: 0.9 },
    { id: 'op_door_bed', wallId: 'w_mid_v', type: 'door-single', position: 0.35, width: 0.85, height: 2.1, sillHeight: 0 },
    { id: 'op_door_bath', wallId: 'w_mid_v', type: 'door-single', position: 0.82, width: 0.75, height: 2.05, sillHeight: 0, flip: true },
  ];

  const rooms: Room[] = [
    {
      id: 'r_living',
      name: 'Phòng khách & Bếp',
      floorMaterial: 'wood-oak',
      points: [
        { x: -4, y: -3 },
        { x: 0.5, y: -3 },
        { x: 0.5, y: 3 },
        { x: -4, y: 3 },
      ],
    },
    {
      id: 'r_bed1',
      name: 'Phòng ngủ',
      floorMaterial: 'wood-walnut',
      points: [
        { x: 0.5, y: -3 },
        { x: 4, y: -3 },
        { x: 4, y: 0.8 },
        { x: 0.5, y: 0.8 },
      ],
    },
    {
      id: 'r_bath1',
      name: 'Phòng tắm',
      floorMaterial: 'tile-white',
      points: [
        { x: 0.5, y: 0.8 },
        { x: 4, y: 0.8 },
        { x: 4, y: 3 },
        { x: 0.5, y: 3 },
      ],
    },
  ];

  const furniture: FurnitureItem[] = [
    // Living area
    makeFurn('f_rug1', 'rug', -2.0, 0.9, 0),
    makeFurn('f_sofa1', 'sofa-3', -2.3, 1.85, 180, { color: '#475569' }),
    makeFurn('f_ct1', 'coffee-table', -2.3, 0.75, 0),
    makeFurn('f_tv1', 'tv-stand', -0.05, 0.9, 270),
    makeFurn('f_plant1', 'potted-plant', -3.55, 2.55, 0),
    // Kitchen top-left
    makeFurn('f_kc1', 'kitchen-counter-sink', -2.7, -2.55, 0),
    makeFurn('f_stove1', 'kitchen-stove', -1.0, -2.55, 0),
    makeFurn('f_fridge1', 'fridge', -0.05, -2.5, 0),
    makeFurn('f_dt1', 'dining-table-round', -2.4, -1.1, 0),
    // Bedroom
    makeFurn('f_bed1', 'bed-double', 2.8, -1.4, 270, { color: '#c89d6c' }),
    makeFurn('f_ns1', 'nightstand', 3.55, -2.5, 270),
    makeFurn('f_wr1', 'wardrobe', 2.0, -2.58, 0),
    makeFurn('f_lamp1', 'floor-lamp', 3.55, 0.35, 0),
    // Bathroom
    makeFurn('f_shower1', 'shower-cabin', 3.35, 2.35, 0),
    makeFurn('f_toilet1', 'toilet', 2.2, 2.52, 180),
    makeFurn('f_sink1', 'bathroom-sink', 1.35, 2.6, 180),
  ];

  return {
    id: 'tpl-1pn',
    name: 'Căn hộ 1 phòng ngủ hiện đại',
    updatedAt: new Date().toISOString(),
    walls,
    openings,
    rooms,
    furniture,
  };
}

/** Template 2: Căn hộ 2 phòng ngủ (10m x 7.8m = 78 m²) — Default Starter */
function createTwoBedroomApartment(): ProjectData {
  const walls: Wall[] = [
    // Outer walls (x: -5..5, y: -3.9..3.9)
    makeWall('w_top', -5, -3.9, 5, -3.9),
    makeWall('w_right', 5, -3.9, 5, 3.9),
    makeWall('w_bottom', 5, 3.9, -5, 3.9),
    makeWall('w_left', -5, 3.9, -5, -3.9),
    // Living/Kitchen divider on right (x = 0.6)
    makeWall('w_vert_main', 0.6, -3.9, 0.6, 3.9),
    // Horizontal divider between Bed 1 (top-right) and Bath + Bed 2 (bottom-right)
    makeWall('w_horz_r1', 0.6, -0.3, 5, -0.3),
    // Vertical divider between Bathroom (0.6..2.8, -0.3..3.9) and Bed 2 (2.8..5) -> better: Bath (0.6..5, -0.3..1.4) and Bed 2 (0.6..5, 1.4..3.9)
    makeWall('w_horz_r2', 0.6, 1.4, 5, 1.4),
    // Short partial divider between Kitchen (top-left) and Living (bottom-left)
    makeWall('w_kit_div', -5, -0.5, -2.6, -0.5),
  ];

  const openings: Opening[] = [
    // Entrance door
    { id: 'op_entry', wallId: 'w_bottom', type: 'door-double', position: 0.72, width: 1.3, height: 2.2, sillHeight: 0 },
    // Living large window
    { id: 'op_win_liv', wallId: 'w_left', type: 'window-wide', position: 0.72, width: 2.2, height: 1.5, sillHeight: 0.8 },
    // Kitchen window
    { id: 'op_win_kit', wallId: 'w_top', type: 'window-standard', position: 0.25, width: 1.4, height: 1.2, sillHeight: 1.05 },
    // Master bedroom window
    { id: 'op_win_bed1', wallId: 'w_right', type: 'window-wide', position: 0.22, width: 1.8, height: 1.4, sillHeight: 0.9 },
    // Second bedroom window
    { id: 'op_win_bed2', wallId: 'w_right', type: 'window-standard', position: 0.84, width: 1.4, height: 1.35, sillHeight: 0.9 },
    // Interior doors
    { id: 'op_door_bed1', wallId: 'w_vert_main', type: 'door-single', position: 0.28, width: 0.88, height: 2.1, sillHeight: 0 },
    { id: 'op_door_bath', wallId: 'w_vert_main', type: 'door-single', position: 0.57, width: 0.78, height: 2.05, sillHeight: 0 },
    { id: 'op_door_bed2', wallId: 'w_vert_main', type: 'door-single', position: 0.84, width: 0.88, height: 2.1, sillHeight: 0, flip: true },
  ];

  const rooms: Room[] = [
    {
      id: 'r_living',
      name: 'Phòng khách',
      floorMaterial: 'wood-oak',
      points: [
        { x: -5, y: -0.5 },
        { x: 0.6, y: -0.5 },
        { x: 0.6, y: 3.9 },
        { x: -5, y: 3.9 },
      ],
    },
    {
      id: 'r_kitchen',
      name: 'Bếp & Phòng ăn',
      floorMaterial: 'tile-marble',
      points: [
        { x: -5, y: -3.9 },
        { x: 0.6, y: -3.9 },
        { x: 0.6, y: -0.5 },
        { x: -5, y: -0.5 },
      ],
    },
    {
      id: 'r_bed1',
      name: 'Phòng ngủ Master',
      floorMaterial: 'wood-walnut',
      points: [
        { x: 0.6, y: -3.9 },
        { x: 5, y: -3.9 },
        { x: 5, y: -0.3 },
        { x: 0.6, y: -0.3 },
      ],
    },
    {
      id: 'r_bath',
      name: 'Phòng tắm',
      floorMaterial: 'tile-white',
      points: [
        { x: 0.6, y: -0.3 },
        { x: 5, y: -0.3 },
        { x: 5, y: 1.4 },
        { x: 0.6, y: 1.4 },
      ],
    },
    {
      id: 'r_bed2',
      name: 'Phòng ngủ 2 & Làm việc',
      floorMaterial: 'wood-oak',
      points: [
        { x: 0.6, y: 1.4 },
        { x: 5, y: 1.4 },
        { x: 5, y: 3.9 },
        { x: 0.6, y: 3.9 },
      ],
    },
  ];

  const furniture: FurnitureItem[] = [
    // Living room
    makeFurn('f_rug', 'rug', -2.6, 1.5, 0),
    makeFurn('f_sofa', 'sofa-l', -3.3, 1.45, 90, { color: '#3b5b8a' }),
    makeFurn('f_coffee', 'coffee-table', -2.2, 1.55, 90),
    makeFurn('f_tv', 'tv-stand', 0.15, 1.55, 270),
    makeFurn('f_plant1', 'potted-plant', -4.5, 3.35, 0),
    makeFurn('f_lamp1', 'floor-lamp', -4.45, 0.1, 0),

    // Kitchen & Dining
    makeFurn('f_k_sink', 'kitchen-counter-sink', -3.65, -3.45, 0),
    makeFurn('f_k_stove', 'kitchen-stove', -1.9, -3.45, 0),
    makeFurn('f_k_fridge', 'fridge', -0.8, -3.4, 0),
    makeFurn('f_dining', 'dining-table-6', -2.4, -1.75, 0),
    makeFurn('f_buffet', 'buffet-cabinet', -4.6, -2.0, 90),

    // Master bedroom
    makeFurn('f_bed_master', 'bed-king', 3.4, -2.15, 270, { color: '#7b5438', secondaryColor: '#e2d4c0' }),
    makeFurn('f_ns_1', 'nightstand', 4.55, -3.35, 270),
    makeFurn('f_ns_2', 'nightstand', 4.55, -0.95, 270),
    makeFurn('f_wr_1', 'wardrobe', 2.0, -3.45, 0),
    makeFurn('f_vanity', 'vanity-table', 1.7, -0.72, 180),

    // Bathroom
    makeFurn('f_bath_tub', 'bathtub', 4.0, 0.55, 0),
    makeFurn('f_bath_toilet', 'toilet', 2.6, 0.18, 0),
    makeFurn('f_bath_sink', 'bathroom-sink', 1.7, 0.1, 0),

    // Bedroom 2 & Study
    makeFurn('f_bed_2', 'bed-single', 3.8, 3.15, 270, { color: '#c89d6c', secondaryColor: '#93c5fd' }),
    makeFurn('f_desk', 'office-desk', 2.2, 1.9, 0),
    makeFurn('f_ochair', 'office-chair', 2.2, 2.55, 180),
    makeFurn('f_bookshelf', 'bookshelf', 4.65, 2.05, 270),
  ];

  return {
    id: 'tpl-2pn',
    name: 'Căn hộ 2 phòng ngủ hiện đại',
    updatedAt: new Date().toISOString(),
    walls,
    openings,
    rooms,
    furniture,
  };
}

/** Template 3: Biệt thự mini 1 tầng (12m x 10m = 120 m²) */
function createMiniVilla(): ProjectData {
  const walls: Wall[] = [
    // Outer perimeter (x: -6..6, y: -5..5)
    makeWall('w_top', -6, -5, 6, -5),
    makeWall('w_right', 6, -5, 6, 5),
    makeWall('w_bottom', 6, 5, -6, 5),
    makeWall('w_left', -6, 5, -6, -5),
    // Vertical spine x = 0.5
    makeWall('w_spine_v', 0.5, -5, 0.5, 5),
    // Left side horizontal split y = 0 (Kitchen+Dining top-left, Grand Living bottom-left)
    makeWall('w_left_h', -6, 0, -1.5, 0),
    // Right side horizontal splits: Master Bed (-5..-0.5), Bath+Office (-0.5..2.2), Bed 2 (2.2..5)
    makeWall('w_right_h1', 0.5, -0.5, 6, -0.5),
    makeWall('w_right_h2', 0.5, 2.0, 6, 2.0),
    // Split middle-right into Bath (0.5..3.2) and Office (3.2..6)
    makeWall('w_mid_r_v', 3.2, -0.5, 3.2, 2.0),
  ];

  const openings: Opening[] = [
    { id: 'op_main', wallId: 'w_bottom', type: 'door-double', position: 0.72, width: 1.5, height: 2.25, sillHeight: 0 },
    { id: 'op_slide', wallId: 'w_left', type: 'door-sliding', position: 0.75, width: 2.4, height: 2.2, sillHeight: 0 },
    { id: 'op_win_k', wallId: 'w_top', type: 'window-wide', position: 0.24, width: 2.0, height: 1.3, sillHeight: 1.0 },
    { id: 'op_win_m', wallId: 'w_right', type: 'window-wide', position: 0.22, width: 2.2, height: 1.5, sillHeight: 0.85 },
    { id: 'op_win_of', wallId: 'w_right', type: 'window-standard', position: 0.58, width: 1.4, height: 1.35, sillHeight: 0.9 },
    { id: 'op_win_b2', wallId: 'w_right', type: 'window-standard', position: 0.85, width: 1.6, height: 1.35, sillHeight: 0.9 },
    // Interior doors
    { id: 'op_d_m', wallId: 'w_spine_v', type: 'door-single', position: 0.28, width: 0.9, height: 2.15, sillHeight: 0 },
    { id: 'op_d_bath', wallId: 'w_spine_v', type: 'door-single', position: 0.58, width: 0.8, height: 2.05, sillHeight: 0 },
    { id: 'op_d_b2', wallId: 'w_spine_v', type: 'door-single', position: 0.85, width: 0.9, height: 2.15, sillHeight: 0, flip: true },
    { id: 'op_d_off', wallId: 'w_right_h2', type: 'door-single', position: 0.72, width: 0.85, height: 2.1, sillHeight: 0 },
  ];

  const rooms: Room[] = [
    {
      id: 'r_living',
      name: 'Phòng khách lớn',
      floorMaterial: 'tile-marble',
      points: [
        { x: -6, y: 0 },
        { x: 0.5, y: 0 },
        { x: 0.5, y: 5 },
        { x: -6, y: 5 },
      ],
    },
    {
      id: 'r_kitchen',
      name: 'Bếp & Phòng ăn',
      floorMaterial: 'wood-oak',
      points: [
        { x: -6, y: -5 },
        { x: 0.5, y: -5 },
        { x: 0.5, y: 0 },
        { x: -6, y: 0 },
      ],
    },
    {
      id: 'r_master',
      name: 'Phòng ngủ Master',
      floorMaterial: 'wood-walnut',
      points: [
        { x: 0.5, y: -5 },
        { x: 6, y: -5 },
        { x: 6, y: -0.5 },
        { x: 0.5, y: -0.5 },
      ],
    },
    {
      id: 'r_bath',
      name: 'Phòng tắm lớn',
      floorMaterial: 'tile-concrete',
      points: [
        { x: 0.5, y: -0.5 },
        { x: 3.2, y: -0.5 },
        { x: 3.2, y: 2.0 },
        { x: 0.5, y: 2.0 },
      ],
    },
    {
      id: 'r_office',
      name: 'Phòng làm việc',
      floorMaterial: 'carpet-grey',
      points: [
        { x: 3.2, y: -0.5 },
        { x: 6, y: -0.5 },
        { x: 6, y: 2.0 },
        { x: 3.2, y: 2.0 },
      ],
    },
    {
      id: 'r_bed2',
      name: 'Phòng ngủ phụ',
      floorMaterial: 'wood-oak',
      points: [
        { x: 0.5, y: 2.0 },
        { x: 6, y: 2.0 },
        { x: 6, y: 5 },
        { x: 0.5, y: 5 },
      ],
    },
  ];

  const furniture: FurnitureItem[] = [
    // Grand Living
    makeFurn('f_rug', 'rug', -2.8, 2.3, 0, { width: 3.0, depth: 2.0 }),
    makeFurn('f_sofa_l', 'sofa-l', -3.7, 2.1, 90, { color: '#4a7c6f' }),
    makeFurn('f_arm', 'armchair', -2.6, 3.85, 180, { color: '#a65e46' }),
    makeFurn('f_ct', 'coffee-table', -2.4, 2.2, 90),
    makeFurn('f_tv', 'tv-stand', 0.05, 2.2, 270),
    makeFurn('f_pl1', 'potted-plant', -5.4, 4.4, 0),
    makeFurn('f_pl2', 'potted-plant', 0.0, 4.4, 0),

    // Kitchen & Dining
    makeFurn('f_ks', 'kitchen-counter-sink', -4.4, -4.55, 0),
    makeFurn('f_st', 'kitchen-stove', -2.5, -4.55, 0),
    makeFurn('f_fr', 'fridge', -1.2, -4.5, 0),
    makeFurn('f_isl', 'kitchen-island', -3.5, -3.0, 0),
    makeFurn('f_din', 'dining-table-6', -2.4, -1.25, 0),
    makeFurn('f_buf', 'buffet-cabinet', -5.55, -2.4, 90),

    // Master bedroom
    makeFurn('f_m_bed', 'bed-king', 4.3, -2.75, 270, { color: '#7b5438' }),
    makeFurn('f_m_ns1', 'nightstand', 5.5, -4.0, 270),
    makeFurn('f_m_ns2', 'nightstand', 5.5, -1.5, 270),
    makeFurn('f_m_wr', 'wardrobe', 2.2, -4.55, 0),
    makeFurn('f_m_van', 'vanity-table', 2.0, -0.95, 180),
    makeFurn('f_m_lamp', 'floor-lamp', 1.1, -4.45, 0),

    // Bath
    makeFurn('f_b_tub', 'bathtub', 2.0, 1.45, 180),
    makeFurn('f_b_sh', 'shower-cabin', 2.55, 0.15, 0),
    makeFurn('f_b_toi', 'toilet', 1.5, -0.05, 0),
    makeFurn('f_b_sk', 'bathroom-sink', 0.9, 1.15, 90),

    // Office
    makeFurn('f_o_dk', 'corner-desk', 4.9, 0.45, 270),
    makeFurn('f_o_ch', 'office-chair', 4.3, 0.7, 45),
    makeFurn('f_o_bs', 'bookshelf', 3.55, 0.65, 90),

    // Bed 2
    makeFurn('f_b2_bed', 'bed-double', 4.5, 3.6, 270, { color: '#c89d6c' }),
    makeFurn('f_b2_wr', 'wardrobe', 2.2, 4.55, 180),
    makeFurn('f_b2_ns', 'nightstand', 5.5, 2.5, 270),
  ];

  return {
    id: 'tpl-villa',
    name: 'Biệt thự mini 1 tầng sang trọng',
    updatedAt: new Date().toISOString(),
    walls,
    openings,
    rooms,
    furniture,
  };
}

export const HOUSE_TEMPLATES: HouseTemplate[] = [
  {
    id: 'tpl-2pn',
    name: 'Căn hộ 2 phòng ngủ',
    subtitle: 'Bố cục phổ biến, tối ưu không gian cho gia đình 3-4 người',
    areaLabel: '78 m²',
    roomsSummary: 'Phòng khách • Bếp & Ăn • 2 Phòng ngủ • 1 Phòng tắm',
    create: createTwoBedroomApartment,
  },
  {
    id: 'tpl-1pn',
    name: 'Căn hộ 1 phòng ngủ',
    subtitle: 'Thiết kế gọn gàng, hiện đại cho người độc thân hoặc cặp đôi',
    areaLabel: '48 m²',
    roomsSummary: 'Phòng khách & Bếp mở • 1 Phòng ngủ • 1 Phòng tắm',
    create: createOneBedroomApartment,
  },
  {
    id: 'tpl-villa',
    name: 'Biệt thự mini 1 tầng',
    subtitle: 'Không gian rộng rãi có đảo bếp, phòng làm việc và phòng tắm lớn',
    areaLabel: '120 m²',
    roomsSummary: 'Phòng khách lớn • Bếp đảo • 2 Phòng ngủ • Phòng làm việc • Phòng tắm',
    create: createMiniVilla,
  },
];

export function createEmptyProject(name = 'Thiết kế nhà mới'): ProjectData {
  return {
    id: `proj_${Date.now().toString(36)}`,
    name,
    updatedAt: new Date().toISOString(),
    walls: [],
    openings: [],
    rooms: [],
    furniture: [],
  };
}
