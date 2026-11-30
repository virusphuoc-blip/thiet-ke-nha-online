import {
  COST_TIERS,
  DEFAULT_WALL_COLOR,
  DEFAULT_WALL_HEIGHT,
  DEFAULT_WALL_THICKNESS,
  HOUSE_STYLES,
} from '../constants/app';
import { getCatalogItem } from '../data/furnitureCatalog';
import type {
  CostSettings,
  FloorMaterialId,
  FurnitureItem,
  HouseSpecs,
  Opening,
  ProjectData,
  Room,
  Wall,
} from '../types/floorplan';
import { createId } from './geometry';

function makeWall(
  id: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  exteriorColor: string,
): Wall {
  return {
    id,
    start: { x: Number(x1.toFixed(2)), y: Number(y1.toFixed(2)) },
    end: { x: Number(x2.toFixed(2)), y: Number(y2.toFixed(2)) },
    thickness: DEFAULT_WALL_THICKNESS,
    height: DEFAULT_WALL_HEIGHT,
    color,
    exteriorColor,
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
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    width: item.width,
    depth: item.depth,
    height: item.height,
    rotation,
    color: item.defaultColor,
    secondaryColor: item.secondaryColor,
    ...overrides,
  };
}

export function createDefaultSpecs(overrides?: Partial<HouseSpecs>): HouseSpecs {
  const style = overrides?.style ?? 'modern';
  const stylePreset = HOUSE_STYLES.find((s) => s.id === style) ?? HOUSE_STYLES[0];
  const landWidth = overrides?.landWidth ?? 10;
  const landDepth = overrides?.landDepth ?? 16;
  const landArea = overrides?.landArea ?? Number((landWidth * landDepth).toFixed(1));
  const buildingArea = overrides?.buildingArea ?? 90;
  const floors = overrides?.floors ?? 2;
  const totalFloorArea =
    overrides?.totalFloorArea ?? Number((buildingArea * floors).toFixed(1));

  return {
    landWidth,
    landDepth,
    landArea,
    buildingArea,
    floors,
    totalFloorArea,
    bedrooms: overrides?.bedrooms ?? 3,
    bathrooms: overrides?.bathrooms ?? 2,
    style,
    orientation: overrides?.orientation ?? 'Đông Nam',
    exteriorWallColor: overrides?.exteriorWallColor ?? stylePreset.defaultWall,
    roofType: overrides?.roofType ?? stylePreset.defaultRoof,
    roofColor: overrides?.roofColor ?? (style === 'thai' ? '#8f3f32' : '#3e4650'),
    gateType: overrides?.gateType ?? stylePreset.defaultGate,
    gateColor: overrides?.gateColor ?? (style === 'neoclassical' ? '#7a5c38' : '#232830'),
    hasFence: overrides?.hasFence ?? true,
    fenceColor: overrides?.fenceColor ?? '#e5e0d8',
    yardMaterial: overrides?.yardMaterial,
    hasGarage: overrides?.hasGarage ?? false,
    hasPatioCanopy: overrides?.hasPatioCanopy ?? false,
    hasPool: overrides?.hasPool ?? false,
    hasRooftopTerrace: overrides?.hasRooftopTerrace ?? false,
    hasSkylight: overrides?.hasSkylight ?? false,
  };
}

export function createDefaultCostSettings(
  tier: CostSettings['tier'] = 'standard',
): CostSettings {
  const cfg = COST_TIERS.find((t) => t.id === tier) ?? COST_TIERS[1];
  return {
    tier,
    roughUnitPrice: cfg.roughUnitPrice,
    finishingUnitPrice: cfg.finishingUnitPrice,
  };
}

/**
 * Generates a realistic, architecturally proportioned 2D + 3D house project
 * directly from user-entered parameters (land size, building area, floors, bedrooms,
 * bathrooms, architectural style, orientation, roof & gate).
 */
export function generateHouseFromSpecs(
  name: string,
  specsInput: Partial<HouseSpecs>,
  costTier: CostSettings['tier'] = 'standard',
): ProjectData {
  const specs = createDefaultSpecs(specsInput);

  // Derive realistic building footprint width (bw) x depth (bd) within the land plot
  const maxBw = Math.max(4.5, specs.landWidth - (specs.landWidth >= 9 ? 1.6 : 0.4));
  const maxBd = Math.max(5.5, specs.landDepth - (specs.landDepth >= 12 ? 3.2 : 1.2));
  const targetRatio = specs.landWidth / Math.max(1, specs.landDepth);
  let bw = Math.sqrt(specs.buildingArea * Math.max(0.55, Math.min(1.5, targetRatio)));
  bw = Math.max(4.5, Math.min(maxBw, bw));
  let bd = specs.buildingArea / bw;
  if (bd > maxBd) {
    bd = maxBd;
    bw = Math.min(maxBw, Math.max(4.5, specs.buildingArea / bd));
  }
  bw = Number(bw.toFixed(1));
  bd = Number(bd.toFixed(1));

  const halfW = bw / 2;
  const halfD = bd / 2;
  const intWall = DEFAULT_WALL_COLOR;
  const extWall = specs.exteriorWallColor;

  const isTownhouse = bw < 6.4;
  const livingFloor: FloorMaterialId =
    specs.style === 'neoclassical' || specs.style === 'modern' ? 'tile-marble' : 'wood-oak';
  const bedFloor: FloorMaterialId =
    specs.style === 'minimalist' || specs.style === 'japanese' ? 'wood-oak' : 'wood-walnut';
  const kitchenFloor: FloorMaterialId = 'tile-white';
  const bathFloor: FloorMaterialId = 'tile-concrete';

  const walls: Wall[] = [
    makeWall('w_top', -halfW, -halfD, halfW, -halfD, intWall, extWall),
    makeWall('w_right', halfW, -halfD, halfW, halfD, intWall, extWall),
    makeWall('w_bottom', halfW, halfD, -halfW, halfD, intWall, extWall),
    makeWall('w_left', -halfW, halfD, -halfW, -halfD, intWall, extWall),
  ];

  const openings: Opening[] = [];
  const rooms: Room[] = [];
  const furniture: FurnitureItem[] = [];

  const mainDoorType =
    specs.style === 'neoclassical'
      ? 'door-arch'
      : bw >= 7
        ? 'door-double'
        : 'door-glass-wood';

  if (isTownhouse) {
    // Townhouse longitudinal layout: Front Living (+Y), Middle Kitchen & Dining, Back Bedroom + Bath (-Y)
    const yLivingSplit = Number((halfD - bd * 0.38).toFixed(2));
    const yBackSplit = Number((-halfD + bd * 0.34).toFixed(2));
    const xBathSplit = Number((halfW - Math.max(1.8, bw * 0.34)).toFixed(2));

    walls.push(
      makeWall('w_back_h', -halfW, yBackSplit, halfW, yBackSplit, intWall, intWall),
      makeWall('w_bath_v', xBathSplit, -halfD, xBathSplit, yBackSplit, intWall, intWall),
      makeWall('w_liv_part', -halfW, yLivingSplit, -halfW + bw * 0.38, yLivingSplit, intWall, intWall),
    );

    openings.push(
      { id: 'op_main', wallId: 'w_bottom', type: mainDoorType, position: 0.5, width: Math.min(1.6, bw * 0.32), height: 2.3, sillHeight: 0 },
      { id: 'op_win_front', wallId: 'w_bottom', type: 'window-standard', position: 0.18, width: 1.0, height: 1.4, sillHeight: 0.85 },
      { id: 'op_door_bed', wallId: 'w_back_h', type: 'door-single', position: 0.28, width: 0.88, height: 2.15, sillHeight: 0 },
      { id: 'op_door_bath', wallId: 'w_back_h', type: 'door-single', position: 0.82, width: 0.78, height: 2.05, sillHeight: 0, flip: true },
      { id: 'op_win_back', wallId: 'w_top', type: 'window-standard', position: 0.32, width: 1.3, height: 1.35, sillHeight: 0.9 },
    );

    rooms.push(
      {
        id: 'r_living',
        name: 'Phòng khách',
        functionType: 'living',
        floorMaterial: livingFloor,
        points: [
          { x: -halfW, y: yLivingSplit },
          { x: halfW, y: yLivingSplit },
          { x: halfW, y: halfD },
          { x: -halfW, y: halfD },
        ],
      },
      {
        id: 'r_kitchen',
        name: 'Bếp & Phòng ăn',
        functionType: 'kitchen',
        floorMaterial: kitchenFloor,
        points: [
          { x: -halfW, y: yBackSplit },
          { x: halfW, y: yBackSplit },
          { x: halfW, y: yLivingSplit },
          { x: -halfW, y: yLivingSplit },
        ],
      },
      {
        id: 'r_bed1',
        name: 'Phòng ngủ tầng trệt',
        functionType: 'bedroom',
        floorMaterial: bedFloor,
        points: [
          { x: -halfW, y: -halfD },
          { x: xBathSplit, y: -halfD },
          { x: xBathSplit, y: yBackSplit },
          { x: -halfW, y: yBackSplit },
        ],
      },
      {
        id: 'r_bath1',
        name: 'Phòng tắm',
        functionType: 'bathroom',
        floorMaterial: bathFloor,
        points: [
          { x: xBathSplit, y: -halfD },
          { x: halfW, y: -halfD },
          { x: halfW, y: yBackSplit },
          { x: xBathSplit, y: yBackSplit },
        ],
      },
    );

    const livCy = (yLivingSplit + halfD) / 2;
    const kitCy = (yBackSplit + yLivingSplit) / 2;
    const backCy = (-halfD + yBackSplit) / 2;

    furniture.push(
      makeFurn('f_sofa', 'sofa-3', -halfW + 0.65, livCy, 90),
      makeFurn('f_ct', 'coffee-table', 0, livCy, 90),
      makeFurn('f_tv', 'tv-stand', halfW - 0.35, livCy, 270),
      makeFurn('f_plant', 'plant-monstera', -halfW + 0.45, halfD - 0.5, 0),
      makeFurn('f_lamp', 'pendant-lamp', 0, livCy, 0),
      makeFurn('f_ac', 'ac-wall', 0, halfD - 0.2, 180),
      makeFurn('f_ksink', 'kitchen-counter', -halfW + 0.45, kitCy, 90),
      makeFurn('f_fridge', 'fridge', -halfW + 0.48, yBackSplit + 0.55, 90),
      makeFurn('f_dining', 'dining-set', halfW - 1.25, kitCy, 0),
      makeFurn('f_bed1', 'bed-double', (-halfW + xBathSplit) / 2, backCy, 0),
      makeFurn('f_toilet', 'toilet', halfW - 0.45, -halfD + 0.55, 0),
      makeFurn('f_bsink', 'sink-vanity', xBathSplit + 0.5, -halfD + 0.42, 0),
    );
  } else {
    // Wide house / Villa / Garden house layout: Left wing Living + Kitchen/Dining, Right wing Bedrooms + Bath
    const xSplit = Number((bw * 0.06).toFixed(2));
    const yLeftSplit = Number((-halfD + bd * 0.44).toFixed(2));
    const rightHasTwoBeds = specs.bedrooms >= 2;
    const yRightSplit1 = rightHasTwoBeds
      ? Number((-halfD + bd * 0.42).toFixed(2))
      : Number((halfD - Math.max(2.1, bd * 0.32)).toFixed(2));
    const yRightSplit2 = Number((yRightSplit1 + Math.max(1.85, bd * 0.22)).toFixed(2));

    walls.push(
      makeWall('w_spine_v', xSplit, -halfD, xSplit, halfD, intWall, intWall),
      makeWall('w_left_div', -halfW, yLeftSplit, -halfW + (xSplit + halfW) * 0.48, yLeftSplit, intWall, intWall),
      makeWall('w_right_h1', xSplit, yRightSplit1, halfW, yRightSplit1, intWall, intWall),
    );
    if (rightHasTwoBeds) {
      walls.push(makeWall('w_right_h2', xSplit, yRightSplit2, halfW, yRightSplit2, intWall, intWall));
    }

    openings.push(
      { id: 'op_main', wallId: 'w_bottom', type: mainDoorType, position: 0.72, width: 1.5, height: 2.3, sillHeight: 0 },
      { id: 'op_win_liv', wallId: 'w_left', type: 'window-wide', position: 0.72, width: Math.min(2.4, bd * 0.28), height: 1.55, sillHeight: 0.75 },
      { id: 'op_win_kit', wallId: 'w_top', type: 'window-standard', position: 0.24, width: 1.5, height: 1.25, sillHeight: 1.0 },
      { id: 'op_win_bed1', wallId: 'w_right', type: 'window-wide', position: 0.22, width: 1.8, height: 1.45, sillHeight: 0.85 },
      { id: 'op_door_bed1', wallId: 'w_spine_v', type: 'door-single', position: 0.25, width: 0.9, height: 2.15, sillHeight: 0 },
      { id: 'op_door_bath', wallId: 'w_spine_v', type: 'door-single', position: rightHasTwoBeds ? 0.54 : 0.82, width: 0.8, height: 2.05, sillHeight: 0 },
    );
    if (rightHasTwoBeds) {
      openings.push(
        { id: 'op_door_bed2', wallId: 'w_spine_v', type: 'door-single', position: 0.84, width: 0.88, height: 2.15, sillHeight: 0, flip: true },
        { id: 'op_win_bed2', wallId: 'w_right', type: 'window-standard', position: 0.84, width: 1.4, height: 1.35, sillHeight: 0.9 },
      );
    }

    rooms.push(
      {
        id: 'r_living',
        name: 'Phòng khách',
        functionType: 'living',
        floorMaterial: livingFloor,
        points: [
          { x: -halfW, y: yLeftSplit },
          { x: xSplit, y: yLeftSplit },
          { x: xSplit, y: halfD },
          { x: -halfW, y: halfD },
        ],
      },
      {
        id: 'r_kitchen',
        name: 'Bếp & Phòng ăn',
        functionType: 'kitchen',
        floorMaterial: kitchenFloor,
        points: [
          { x: -halfW, y: -halfD },
          { x: xSplit, y: -halfD },
          { x: xSplit, y: yLeftSplit },
          { x: -halfW, y: yLeftSplit },
        ],
      },
      {
        id: 'r_bed1',
        name: 'Phòng ngủ Master',
        functionType: 'bedroom',
        floorMaterial: bedFloor,
        points: [
          { x: xSplit, y: -halfD },
          { x: halfW, y: -halfD },
          { x: halfW, y: yRightSplit1 },
          { x: xSplit, y: yRightSplit1 },
        ],
      },
    );

    if (rightHasTwoBeds) {
      rooms.push(
        {
          id: 'r_bath',
          name: 'Phòng tắm',
          functionType: 'bathroom',
          floorMaterial: bathFloor,
          points: [
            { x: xSplit, y: yRightSplit1 },
            { x: halfW, y: yRightSplit1 },
            { x: halfW, y: yRightSplit2 },
            { x: xSplit, y: yRightSplit2 },
          ],
        },
        {
          id: 'r_bed2',
          name: 'Phòng ngủ 2',
          functionType: 'bedroom',
          floorMaterial: 'wood-oak',
          points: [
            { x: xSplit, y: yRightSplit2 },
            { x: halfW, y: yRightSplit2 },
            { x: halfW, y: halfD },
            { x: xSplit, y: halfD },
          ],
        },
      );
    } else {
      rooms.push({
        id: 'r_bath',
        name: 'Phòng tắm',
        functionType: 'bathroom',
        floorMaterial: bathFloor,
        points: [
          { x: xSplit, y: yRightSplit1 },
          { x: halfW, y: yRightSplit1 },
          { x: halfW, y: halfD },
          { x: xSplit, y: halfD },
        ],
      });
    }

    const leftCx = (-halfW + xSplit) / 2;
    const livCy = (yLeftSplit + halfD) / 2;
    const kitCy = (-halfD + yLeftSplit) / 2;
    const rightCx = (xSplit + halfW) / 2;
    const bed1Cy = (-halfD + yRightSplit1) / 2;

    furniture.push(
      makeFurn('f_rug', 'rug', leftCx - 0.2, livCy, 0),
      makeFurn('f_sofa', 'sofa-l', -halfW + 1.15, livCy, 90),
      makeFurn('f_ct', 'coffee-table', leftCx + 0.1, livCy, 90),
      makeFurn('f_tv', 'tv-stand', xSplit - 0.36, livCy, 270),
      makeFurn('f_plant', 'plant-monstera', -halfW + 0.5, halfD - 0.55, 0),
      makeFurn('f_lamp', 'chandelier', leftCx, livCy, 0),
      makeFurn('f_ac', 'ac-wall', leftCx, halfD - 0.25, 180),

      makeFurn('f_ksink', 'kitchen-counter', -halfW + 1.45, -halfD + 0.45, 0),
      makeFurn('f_stove', 'kitchen-stove', -halfW + 3.45, -halfD + 0.45, 0),
      makeFurn('f_fridge', 'fridge', xSplit - 0.65, -halfD + 0.52, 0),
      makeFurn('f_dining', 'dining-set', leftCx, kitCy + 0.45, 0),

      makeFurn('f_bed1', 'bed-king', halfW - 1.35, bed1Cy, 270),
      makeFurn('f_ns1', 'nightstand', halfW - 0.42, bed1Cy - 1.18, 270),
      makeFurn('f_wr1', 'wardrobe', rightCx - 0.45, -halfD + 0.45, 0),
    );

    const bathTop = yRightSplit1;
    const bathMid = rightHasTwoBeds ? (yRightSplit1 + yRightSplit2) / 2 : (yRightSplit1 + halfD) / 2;
    furniture.push(
      makeFurn('f_tub', 'bathtub', halfW - 1.05, bathMid, 0),
      makeFurn('f_toilet', 'toilet', rightCx - 0.35, bathTop + 0.48, 0),
      makeFurn('f_bsink', 'sink-vanity', xSplit + 0.85, bathTop + 0.4, 0),
    );

    if (rightHasTwoBeds) {
      const bed2Cy = (yRightSplit2 + halfD) / 2;
      furniture.push(
        makeFurn('f_bed2', 'bed-double', halfW - 1.25, bed2Cy + 0.15, 270),
        makeFurn('f_desk', 'desk', xSplit + 1.1, yRightSplit2 + 0.52, 0),
        makeFurn('f_ochair', 'office-chair', xSplit + 1.1, yRightSplit2 + 1.18, 180),
      );
    }

    // Outdoor lamp & 1:1 scale SUV in front yard if land has space
    if (specs.landDepth - bd >= 4.0) {
      const yardY = halfD + (specs.landDepth - bd) * 0.36;
      furniture.push(
        makeFurn('f_olamp', 'outdoor-lamp', halfW - 0.6, yardY, 0),
        makeFurn('f_car1', 'car-suv', -halfW * 0.2, yardY + 0.4, 0),
      );
    }
  }

  return {
    id: createId('proj'),
    name: name.trim() || 'Thiết kế nhà mới',
    updatedAt: new Date().toISOString(),
    specs,
    costSettings: createDefaultCostSettings(costTier),
    walls,
    openings,
    rooms,
    furniture,
  };
}
