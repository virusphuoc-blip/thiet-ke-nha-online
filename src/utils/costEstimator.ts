import { getCatalogItem } from '../data/furnitureCatalog';
import type { CostSettings, FurnitureItem, HouseSpecs } from '../types/floorplan';

export interface CostBreakdownRow {
  id: string;
  label: string;
  amount: number;
  percent: number;
  note: string;
}

export interface CostEstimateResult {
  totalCost: number;
  roughTotal: number;
  finishingTotal: number;
  furnitureTotal: number;
  exteriorTotal: number;
  unitAveragePerM2: number;
  rows: CostBreakdownRow[];
}

const ROOF_MULTIPLIER: Record<HouseSpecs['roofType'], number> = {
  flat: 0.35,
  metal: 0.25,
  shed: 0.38,
  japanese: 0.48,
  thai: 0.55,
  mansard: 0.65,
};

const GATE_BASE_COST: Record<HouseSpecs['gateType'], number> = {
  'inox': 18_000_000,
  'double-modern': 24_000_000,
  'sliding-modern': 28_000_000,
  'wood-slat': 32_000_000,
  'art-iron': 36_000_000,
  'cast-aluminum': 68_000_000,
};

export function estimateConstructionCost(
  specs: HouseSpecs,
  costSettings: CostSettings,
  furniture: FurnitureItem[],
): CostEstimateResult {
  const floorArea = Math.max(20, specs.totalFloorArea);
  const footprint = Math.max(20, specs.buildingArea);
  const floors = Math.max(1, specs.floors);

  // Foundation factor increases with number of floors (35%–55% of ground footprint)
  const foundationFactor = Math.min(0.6, 0.32 + floors * 0.06);
  const foundationCost = Math.round(footprint * foundationFactor * costSettings.roughUnitPrice);

  // Structural frame (columns, beams, slabs, masonry walls)
  const frameCost = Math.round(floorArea * costSettings.roughUnitPrice * 0.78);

  // Roof cost based on roof architecture multiplier
  const roofFactor = ROOF_MULTIPLIER[specs.roofType] ?? 0.4;
  const roofCost = Math.round(footprint * roofFactor * costSettings.roughUnitPrice);

  // Architectural finishing (plaster, paint, tiles, ceiling, doors, windows)
  const finishingCost = Math.round(floorArea * costSettings.finishingUnitPrice * 0.8);

  // MEP (Electrical, plumbing, lighting, sanitary rough-in)
  const mepCost = Math.round(floorArea * costSettings.finishingUnitPrice * 0.22);

  // Interior furniture sum from placed items (with sensible baseline if empty)
  const placedFurnitureValue = furniture.reduce((sum, item) => {
    const cat = getCatalogItem(item.type);
    return sum + (cat?.estimatedPriceVnd ?? 4_000_000);
  }, 0);
  const furnitureCost = Math.round(placedFurnitureValue);

  // Gate + perimeter fence + yard landscaping
  const yardArea = Math.max(0, specs.landArea - footprint);
  const fencePerimeter = specs.hasFence ? (specs.landWidth + specs.landDepth) * 2 : 0;
  const gateCost = GATE_BASE_COST[specs.gateType] ?? 25_000_000;
  const yardAndFenceCost = Math.round(
    gateCost + fencePerimeter * 1_650_000 + yardArea * 650_000,
  );

  const rawRows = [
    {
      id: 'foundation',
      label: 'Phần móng & nền',
      amount: foundationCost,
      note: `Hệ số ${Math.round(foundationFactor * 100)}% diện tích trệt (${floors} tầng)`,
    },
    {
      id: 'frame',
      label: 'Khung kết cấu & xây tô',
      amount: frameCost,
      note: `Cột, dầm, sàn bê tông & tường bao ${floorArea} m²`,
    },
    {
      id: 'roof',
      label: 'Hệ mái & chống thấm',
      amount: roofCost,
      note: `Hệ số mái ${Math.round(roofFactor * 100)}% diện tích mái`,
    },
    {
      id: 'finishing',
      label: 'Hoàn thiện (sơn, gạch, cửa)',
      amount: finishingCost,
      note: `Sơn nội/ngoại thất, ốp lát sàn, cửa đi & cửa sổ`,
    },
    {
      id: 'mep',
      label: 'Điện, nước & chiếu sáng',
      amount: mepCost,
      note: 'Hệ thống dây điện âm tường, cấp thoát nước, đèn',
    },
    {
      id: 'furniture',
      label: 'Nội thất đã bố trí',
      amount: furnitureCost,
      note: `${furniture.length} món nội thất trong bản vẽ`,
    },
    {
      id: 'exterior',
      label: 'Cổng, tường rào & sân vườn',
      amount: yardAndFenceCost,
      note: `Sân ${yardArea.toFixed(0)} m²${specs.hasFence ? ' + hàng rào' : ''}`,
    },
  ];

  const totalCost = rawRows.reduce((acc, r) => acc + r.amount, 0);
  const rows: CostBreakdownRow[] = rawRows.map((r) => ({
    ...r,
    percent: totalCost > 0 ? Number(((r.amount / totalCost) * 100).toFixed(1)) : 0,
  }));

  return {
    totalCost,
    roughTotal: foundationCost + frameCost + roofCost,
    finishingTotal: finishingCost + mepCost,
    furnitureTotal: furnitureCost,
    exteriorTotal: yardAndFenceCost,
    unitAveragePerM2: Math.round(totalCost / floorArea),
    rows,
  };
}

export function formatVnd(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `${(amount / 1_000_000_000).toFixed(2)} tỷ`;
  }
  if (amount >= 1_000_000) {
    return `${Math.round(amount / 1_000_000).toLocaleString('vi-VN')} triệu`;
  }
  return `${amount.toLocaleString('vi-VN')} đ`;
}

export function formatVndExact(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')} đ`;
}
