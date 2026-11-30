import { describe, expect, it } from 'vitest';
import {
  FLOOR_LAY_PATTERNS,
  FLOOR_MATERIALS,
  FLOOR_MATERIAL_GROUPS,
  FLOOR_TILE_SIZES,
  GATE_STYLES,
  ROOF_STYLES,
  WALL_COLOR_SWATCHES,
} from '../../constants/app';
import { estimateConstructionCost } from '../../utils/costEstimator';
import { getFengShuiReport } from '../../utils/fengShui';
import {
  createDefaultCostSettings,
  createDefaultSpecs,
  generateHouseFromSpecs,
} from '../../utils/houseGenerator';
import { analyzeMissingItems } from '../../utils/projectAdvisor';
import { FURNITURE_CATALOG, FURNITURE_CATEGORIES } from '../furnitureCatalog';
import { HOUSE_TEMPLATES } from '../templates';

describe('v4.0.0 catalog, floor materials, templates, generator, feng shui, advisor & cost estimator', () => {
  it('has 50+ items across 8 categories (including appliances & vehicles), each with 2+ variants & real glTF paths', () => {
    expect(FURNITURE_CATALOG.length).toBeGreaterThanOrEqual(50);
    expect(FURNITURE_CATEGORIES.length).toBe(8);
    const categories = new Set(FURNITURE_CATALOG.map((item) => item.category));
    expect(categories.size).toBe(8);
    const gltfItems = FURNITURE_CATALOG.filter((item) => Boolean(item.gltfPath));
    expect(gltfItems.length).toBeGreaterThanOrEqual(12);
    for (const item of FURNITURE_CATALOG) {
      expect(item.variants.length).toBeGreaterThanOrEqual(2);
      expect(item.estimatedPriceVnd).toBeGreaterThanOrEqual(0);
    }
  });

  it('provides 20+ floor materials across 4 groups with tile sizes, lay patterns, and per-m2 prices', () => {
    expect(FLOOR_MATERIAL_GROUPS.length).toBe(4);
    expect(FLOOR_TILE_SIZES.length).toBe(3);
    expect(FLOOR_LAY_PATTERNS.length).toBe(3);
    expect(FLOOR_MATERIALS.length).toBeGreaterThanOrEqual(20);
    for (const mat of FLOOR_MATERIALS) {
      expect(mat.pricePerM2).toBeGreaterThan(0);
      expect(mat.textureKey.length).toBeGreaterThan(0);
    }
  });

  it('provides at least 6 roof styles, 8 gate styles, and 20 wall paint colors', () => {
    expect(ROOF_STYLES.length).toBeGreaterThanOrEqual(6);
    expect(GATE_STYLES.length).toBeGreaterThanOrEqual(8);
    expect(WALL_COLOR_SWATCHES.length).toBeGreaterThanOrEqual(20);
  });

  it('provides 30+ editable house templates with realistic geometry & cost', () => {
    expect(HOUSE_TEMPLATES.length).toBeGreaterThanOrEqual(30);
    for (const tpl of HOUSE_TEMPLATES) {
      const project = tpl.create();
      expect(project.walls.length).toBeGreaterThan(3);
      expect(project.rooms.length).toBeGreaterThan(1);
      expect(project.furniture.length).toBeGreaterThan(3);
      expect(project.specs.floors).toBeGreaterThanOrEqual(1);
      expect(project.specs.floors).toBeLessThanOrEqual(5);
    }
  });

  it('generates an initial 3D house from user specifications', () => {
    const generated = generateHouseFromSpecs('Nhà anh Phước — Lộc Ninh', {
      landWidth: 10,
      landDepth: 20,
      buildingArea: 110,
      floors: 3,
      bedrooms: 4,
      bathrooms: 3,
      style: 'thai',
    });
    expect(generated.name).toBe('Nhà anh Phước — Lộc Ninh');
    expect(generated.specs.floors).toBe(3);
    expect(generated.specs.totalFloorArea).toBe(330);
    expect(generated.specs.roofType).toBe('thai');
    expect(generated.walls.length).toBeGreaterThan(4);
    expect(generated.rooms.length).toBeGreaterThanOrEqual(4);
  });

  it('updates construction cost when floor area, floors, floor materials, or furniture change', () => {
    const specsSmall = createDefaultSpecs({ buildingArea: 80, floors: 1, totalFloorArea: 80 });
    const specsLarge = createDefaultSpecs({ buildingArea: 80, floors: 3, totalFloorArea: 240 });
    const settings = createDefaultCostSettings('standard');

    const cheapRooms = [
      {
        id: 'r1',
        name: 'Phòng khách',
        floorMaterial: 'tile-matte' as const,
        points: [
          { x: 0, y: 0 },
          { x: 10, y: 0 },
          { x: 10, y: 8 },
          { x: 0, y: 8 },
        ],
      },
    ];
    const marbleRooms = [
      {
        ...cheapRooms[0],
        floorMaterial: 'stone-marble-real' as const,
      },
    ];

    const costSmall = estimateConstructionCost(specsSmall, settings, [], cheapRooms);
    const costMarble = estimateConstructionCost(specsSmall, settings, [], marbleRooms);
    const costLarge = estimateConstructionCost(specsLarge, settings, [], cheapRooms);

    expect(costMarble.flooringTotal).toBeGreaterThan(costSmall.flooringTotal * 2);
    expect(costLarge.totalCost).toBeGreaterThan(costSmall.totalCost * 2);
    expect(costSmall.rows.length).toBe(9);

    const totalPct = costSmall.rows.reduce((sum, item) => sum + item.percent, 0);
    expect(totalPct).toBeGreaterThanOrEqual(98);
    expect(totalPct).toBeLessThanOrEqual(102);
  });

  it('returns feng shui advice and detects missing items via smart advisor', () => {
    const report = getFengShuiReport('Đông Nam');
    expect(report.group).toBe('Đông Tứ Trạch');
    expect(report.angleDeg).toBe(135);

    const house = generateHouseFromSpecs('Test Advisor', { floors: 2 });
    house.furniture = [];
    const missing = analyzeMissingItems(house);
    expect(missing.length).toBeGreaterThanOrEqual(5);
  });
});
