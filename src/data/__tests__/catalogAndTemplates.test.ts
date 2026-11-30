import { describe, expect, it } from 'vitest';
import { FURNITURE_CATALOG, FURNITURE_CATEGORIES } from '../furnitureCatalog';
import { HOUSE_TEMPLATES } from '../templates';
import { totalFloorArea } from '../../utils/geometry';

describe('furniture catalog & house templates', () => {
  it('has at least 30 distinct furniture items across 6 categories', () => {
    expect(FURNITURE_CATEGORIES).toHaveLength(6);
    expect(FURNITURE_CATALOG.length).toBeGreaterThanOrEqual(30);

    const uniqueTypes = new Set(FURNITURE_CATALOG.map((i) => i.type));
    expect(uniqueTypes.size).toBe(FURNITURE_CATALOG.length);

    for (const cat of FURNITURE_CATEGORIES) {
      const count = FURNITURE_CATALOG.filter((i) => i.category === cat.id).length;
      expect(count).toBeGreaterThanOrEqual(5);
    }
  });

  it('generates 3 valid house templates with rooms, walls, openings and furniture', () => {
    expect(HOUSE_TEMPLATES).toHaveLength(3);
    for (const tpl of HOUSE_TEMPLATES) {
      const data = tpl.create();
      expect(data.walls.length).toBeGreaterThanOrEqual(4);
      expect(data.rooms.length).toBeGreaterThanOrEqual(3);
      expect(data.openings.length).toBeGreaterThanOrEqual(4);
      expect(data.furniture.length).toBeGreaterThanOrEqual(12);
      expect(totalFloorArea(data.rooms)).toBeGreaterThan(40);
    }
  });
});
