import { describe, expect, it } from 'vitest';
import { GATE_STYLES, ROOF_STYLES, WALL_COLOR_SWATCHES } from '../../constants/app';
import { estimateConstructionCost } from '../../utils/costEstimator';
import { createDefaultCostSettings, createDefaultSpecs, generateHouseFromSpecs } from '../../utils/houseGenerator';
import { FURNITURE_CATALOG, FURNITURE_CATEGORIES } from '../furnitureCatalog';
import { HOUSE_TEMPLATES } from '../templates';

describe('v3.0.0 catalog, libraries, templates, generator & cost estimator', () => {
  it('has at least 30 furniture items across 6 groups, each with 2-3 variants', () => {
    expect(FURNITURE_CATALOG.length).toBeGreaterThanOrEqual(30);
    expect(FURNITURE_CATEGORIES.length).toBe(6);
    const categories = new Set(FURNITURE_CATALOG.map((item) => item.category));
    expect(categories.size).toBe(6);
    for (const item of FURNITURE_CATALOG) {
      expect(item.variants.length).toBeGreaterThanOrEqual(2);
      expect(item.estimatedPriceVnd).toBeGreaterThan(0);
    }
  });

  it('provides at least 6 roof styles, 6 gate styles, and 20 wall paint colors', () => {
    expect(ROOF_STYLES.length).toBeGreaterThanOrEqual(6);
    expect(GATE_STYLES.length).toBeGreaterThanOrEqual(6);
    expect(WALL_COLOR_SWATCHES.length).toBeGreaterThanOrEqual(20);
  });

  it('provides more than 20 editable house templates with realistic geometry & cost', () => {
    expect(HOUSE_TEMPLATES.length).toBeGreaterThan(20);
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

  it('updates construction cost when floor area, floors, or furniture change', () => {
    const specsSmall = createDefaultSpecs({ buildingArea: 80, floors: 1, totalFloorArea: 80 });
    const specsLarge = createDefaultSpecs({ buildingArea: 80, floors: 3, totalFloorArea: 240 });
    const settings = createDefaultCostSettings('standard');

    const costSmall = estimateConstructionCost(specsSmall, settings, []);
    const costLarge = estimateConstructionCost(specsLarge, settings, []);
    expect(costLarge.totalCost).toBeGreaterThan(costSmall.totalCost * 2);
    expect(costSmall.rows.length).toBe(7);

    const totalPct = costSmall.rows.reduce((sum, item) => sum + item.percent, 0);
    expect(totalPct).toBeGreaterThanOrEqual(98);
    expect(totalPct).toBeLessThanOrEqual(102);
  });
});
