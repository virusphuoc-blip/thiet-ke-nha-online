import { COST_TIERS, FLOOR_MATERIALS } from '../constants/app';
import { getCatalogItem } from '../data/furnitureCatalog';
import type { CostSettings, CostTier, FurnitureItem, HouseSpecs, Room } from '../types/floorplan';
import { polygonArea } from './geometry';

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
  flooringTotal: number;
  furnitureTotal: number;
  appliancesTotal: number;
  exteriorTotal: number;
  unitAveragePerM2: number;
  rows: CostBreakdownRow[];
}

export function createDefaultCostSettings(tier: CostTier = 'standard'): CostSettings {
  const preset = COST_TIERS.find((t) => t.id === tier) ?? COST_TIERS[1];
  return {
    tier: preset.id,
    roughUnitPrice: preset.roughUnitPrice,
    finishingUnitPrice: preset.finishingUnitPrice,
  };
}

export function estimateConstructionCost(
  specs: HouseSpecs,
  settings: CostSettings,
  furniture: FurnitureItem[],
  rooms: Room[] = [],
): CostEstimateResult {
  const floors = Math.max(1, Math.min(5, specs.floors || 1));
  const totalArea = Math.max(20, specs.totalFloorArea || specs.buildingArea * floors);
  const footprint = Math.max(20, specs.buildingArea || totalArea / floors);

  const foundationFactor = floors === 1 ? 0.35 : floors === 2 ? 0.44 : 0.52;
  const roofFactor =
    specs.roofType === 'thai'
      ? 0.55
      : specs.roofType === 'japanese'
        ? 0.5
        : specs.roofType === 'mansard'
          ? 0.65
          : specs.roofType === 'flat'
            ? 0.35
            : specs.roofType === 'shed'
              ? 0.4
              : 0.28;

  const foundationCost = footprint * foundationFactor * settings.roughUnitPrice;
  const structureCost = totalArea * settings.roughUnitPrice * 0.78;
  const roofCost = footprint * roofFactor * settings.roughUnitPrice;

  // Floor materials cost calculated per m² of each room (v4)
  let flooringCost = 0;
  let measuredRoomArea = 0;
  for (const room of rooms) {
    const area = polygonArea(room.points);
    const mat = FLOOR_MATERIALS.find((m) => m.id === room.floorMaterial);
    const unitPrice = mat?.pricePerM2 ?? 420_000;
    flooringCost += area * unitPrice;
    measuredRoomArea += area;
  }
  if (measuredRoomArea < 10) {
    flooringCost = totalArea * 460_000;
  } else if (floors > 1) {
    flooringCost *= floors;
  }

  const finishingCost = Math.max(0, totalArea * settings.finishingUnitPrice * 0.8 - flooringCost * 0.35);
  const mepCost = totalArea * (settings.roughUnitPrice * 0.1 + settings.finishingUnitPrice * 0.12);

  // Separate Furniture vs Electrical Appliances (cars have price 0)
  let furnitureCost = 0;
  let appliancesCost = 0;
  let furnitureCount = 0;
  let appliancesCount = 0;
  for (const item of furniture) {
    const cat = getCatalogItem(item.type);
    const price = cat?.estimatedPriceVnd ?? 0;
    if (price <= 0) continue;
    if (item.category === 'appliances') {
      appliancesCost += price;
      appliancesCount += 1;
    } else {
      furnitureCost += price;
      furnitureCount += 1;
    }
  }

  // Exterior + Gate + Fence + v4 Pool / Garage / Canopy / Rooftop
  const yardArea = Math.max(0, specs.landArea - footprint);
  const gateBase =
    specs.gateType === 'cast-aluminum' || specs.gateType === 'villa-arched'
      ? 95_000_000
      : specs.gateType === 'wood-slat' || specs.gateType === 'art-iron' || specs.gateType === 'cnc-laser'
        ? 45_000_000
        : 32_000_000;
  const fenceCost = specs.hasFence ? (specs.landWidth + specs.landDepth * 2) * 1_650_000 : 0;
  const poolCost = specs.hasPool ? 185_000_000 : 0;
  const garageCost = specs.hasGarage ? 55_000_000 : 0;
  const canopyCost = specs.hasPatioCanopy ? 28_000_000 : 0;
  const rooftopCost = specs.hasRooftopTerrace ? 42_000_000 : 0;
  const exteriorCost =
    gateBase + fenceCost + yardArea * 780_000 + poolCost + garageCost + canopyCost + rooftopCost;

  const rawRows = [
    {
      id: 'foundation',
      label: 'Phần móng & nền',
      amount: foundationCost,
      note: `Hệ số ${Math.round(foundationFactor * 100)}% diện tích trệt (${floors} tầng)`,
    },
    {
      id: 'structure',
      label: 'Khung kết cấu & xây tô',
      amount: structureCost,
      note: `Cột, dầm, sàn bê tông & tường bao ${Math.round(totalArea)} m²`,
    },
    {
      id: 'roof',
      label: 'Hệ mái & chống thấm',
      amount: roofCost,
      note: `Hệ số mái ${Math.round(roofFactor * 100)}% diện tích mái`,
    },
    {
      id: 'flooring',
      label: 'Vật liệu sàn nhà (gạch / gỗ / đá)',
      amount: flooringCost,
      note: `Tính theo loại vật liệu từng phòng × ${Math.round(totalArea)} m²`,
    },
    {
      id: 'finishing',
      label: 'Hoàn thiện (sơn, cửa, trần)',
      amount: finishingCost,
      note: 'Sơn nội/ngoại thất, cửa đi/cửa sổ, trần thạch cao',
    },
    {
      id: 'mep',
      label: 'Điện, nước & chiếu sáng',
      amount: mepCost,
      note: 'Hệ thống dây điện âm tường, cấp thoát nước, đèn LED',
    },
    {
      id: 'furniture',
      label: 'Nội thất rời & trang trí',
      amount: furnitureCost,
      note: `${furnitureCount} món nội thất đã bố trí`,
    },
    {
      id: 'appliances',
      label: 'Thiết bị điện tử & điện lạnh',
      amount: appliancesCost,
      note: `${appliancesCount} thiết bị điện (máy lạnh, quạt, đèn, máy giặt…)`,
    },
    {
      id: 'exterior',
      label: 'Cổng, rào, sân vườn & ngoại thất',
      amount: exteriorCost,
      note: [
        `Sân ${Math.round(yardArea)} m²`,
        specs.hasPool ? 'hồ bơi' : '',
        specs.hasGarage ? 'gara' : '',
        specs.hasPatioCanopy ? 'mái che' : '',
      ]
        .filter(Boolean)
        .join(' + '),
    },
  ];

  const totalCost = rawRows.reduce((sum, r) => sum + r.amount, 0);
  const rows: CostBreakdownRow[] = rawRows.map((r) => ({
    ...r,
    amount: Math.round(r.amount),
    percent: totalCost > 0 ? Number(((r.amount / totalCost) * 100).toFixed(1)) : 0,
  }));

  return {
    totalCost: Math.round(totalCost),
    roughTotal: Math.round(foundationCost + structureCost + roofCost),
    finishingTotal: Math.round(finishingCost + mepCost),
    flooringTotal: Math.round(flooringCost),
    furnitureTotal: Math.round(furnitureCost),
    appliancesTotal: Math.round(appliancesCost),
    exteriorTotal: Math.round(exteriorCost),
    unitAveragePerM2: Math.round((foundationCost + structureCost + roofCost + finishingCost + flooringCost + mepCost) / totalArea),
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
  return `${Math.round(amount).toLocaleString('vi-VN')} đ`;
}

export function formatVndExact(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')} đ`;
}
