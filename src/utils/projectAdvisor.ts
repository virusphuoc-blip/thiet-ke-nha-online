import type { ProjectData } from '../types/floorplan';
import { getPlanBounds, polygonCentroid } from './geometry';

export interface AdvisorItem {
  id: string;
  severity: 'important' | 'recommended' | 'nice';
  title: string;
  detail: string;
  actionLabel: string;
  quickAction:
    | { kind: 'add-furniture'; furnitureType: string; x: number; y: number }
    | { kind: 'enable-spec'; key: 'hasFence' | 'hasGarage' | 'hasPool' | 'hasPatioCanopy' | 'hasSkylight' }
    | { kind: 'open-modal'; modal: 'cost' | 'fengshui' | 'dossier' };
}

/**
 * Smart project advisor: inspects rooms, furniture, electrical appliances, exterior & vehicles
 * and suggests missing details with 1-click quick-add actions.
 */
export function analyzeMissingItems(project: ProjectData): AdvisorItem[] {
  const items: AdvisorItem[] = [];
  const bounds = getPlanBounds(project.walls, project.rooms);
  const furnTypes = new Set(project.furniture.map((f) => f.type));

  const findRoomCenter = (fn: string, fallback: { x: number; y: number }) => {
    const r = project.rooms.find(
      (rm) => rm.functionType === fn || rm.name.toLowerCase().includes(fn),
    );
    return r ? polygonCentroid(r.points) : fallback;
  };

  const livingPos = findRoomCenter('living', { x: bounds.centerX - 1.2, y: bounds.centerY + 1 });
  const bedPos = findRoomCenter('bedroom', { x: bounds.centerX + 1.5, y: bounds.centerY - 1 });
  const kitchenPos = findRoomCenter('kitchen', { x: bounds.centerX - 1.5, y: bounds.centerY - 1.2 });
  const bathPos = findRoomCenter('bathroom', { x: bounds.centerX + 2.2, y: bounds.centerY - 2 });
  const yardPos = { x: bounds.centerX, y: bounds.maxY + 2.6 };

  // 1. Bedroom missing bed
  const hasBed = furnTypes.has('bed-king') || furnTypes.has('bed-double') || furnTypes.has('bed-single');
  if (!hasBed) {
    items.push({
      id: 'missing-bed',
      severity: 'important',
      title: 'Phòng ngủ chưa có giường',
      detail: 'Thêm giường ngủ đôi để kiểm tra lối đi và bố cục phòng ngủ.',
      actionLabel: 'Thêm giường đôi',
      quickAction: { kind: 'add-furniture', furnitureType: 'bed-double', x: bedPos.x, y: bedPos.y },
    });
  }

  // 2. Living room missing TV or Sofa
  if (!furnTypes.has('sofa-l') && !furnTypes.has('sofa-3')) {
    items.push({
      id: 'missing-sofa',
      severity: 'important',
      title: 'Phòng khách chưa có bộ Sofa',
      detail: 'Đặt bộ sofa glTF thực tế làm trung tâm sinh hoạt chung.',
      actionLabel: 'Thêm Sofa chữ L',
      quickAction: { kind: 'add-furniture', furnitureType: 'sofa-l', x: livingPos.x, y: livingPos.y },
    });
  }

  if (!furnTypes.has('tv-stand')) {
    items.push({
      id: 'missing-tv',
      severity: 'important',
      title: 'Phòng khách thiếu kệ TV / Smart TV',
      detail: 'Bổ sung kệ TV gỗ kèm màn hình Smart TV 65" để cân đối không gian.',
      actionLabel: 'Thêm kệ TV',
      quickAction: { kind: 'add-furniture', furnitureType: 'tv-stand', x: livingPos.x, y: livingPos.y - 1.8 },
    });
  }

  // 3. Missing Air Conditioner / Ceiling Fan
  if (!furnTypes.has('ac-wall') && !furnTypes.has('ac-standing')) {
    items.push({
      id: 'missing-ac',
      severity: 'recommended',
      title: 'Nhà chưa bố trí máy lạnh',
      detail: 'Thêm máy lạnh Inverter treo tường hoặc tủ đứng cho phòng khách.',
      actionLabel: 'Thêm máy lạnh',
      quickAction: { kind: 'add-furniture', furnitureType: 'ac-wall', x: livingPos.x, y: livingPos.y - 2.1 },
    });
  }

  if (!furnTypes.has('ceiling-fan') && !furnTypes.has('chandelier') && !furnTypes.has('pendant-lamp')) {
    items.push({
      id: 'missing-lighting',
      severity: 'recommended',
      title: 'Thiếu đèn trần / quạt trần chiếu sáng',
      detail: 'Bổ sung đèn chùm hoặc quạt trần để bật sáng đẹp trong chế độ xem buổi tối.',
      actionLabel: 'Thêm đèn chùm',
      quickAction: { kind: 'add-furniture', furnitureType: 'chandelier', x: livingPos.x, y: livingPos.y },
    });
  }

  // 4. Kitchen missing stove or counter
  if (!furnTypes.has('kitchen-stove')) {
    items.push({
      id: 'missing-stove',
      severity: 'important',
      title: 'Khu bếp chưa có bếp nấu & máy hút mùi',
      detail: 'Bổ sung bếp gas/từ kèm lò nướng và máy hút mùi inox.',
      actionLabel: 'Thêm bếp & hút mùi',
      quickAction: { kind: 'add-furniture', furnitureType: 'kitchen-stove', x: kitchenPos.x, y: kitchenPos.y },
    });
  }

  // 5. Bathroom missing sink/mirror or toilet
  if (!furnTypes.has('sink-vanity') && !furnTypes.has('bathroom-mirror')) {
    items.push({
      id: 'missing-bath-mirror',
      severity: 'recommended',
      title: 'Phòng tắm chưa có tủ Lavabo & gương',
      detail: 'Thêm bộ tủ chậu rửa mặt kèm gương LED phòng tắm.',
      actionLabel: 'Thêm Lavabo & gương',
      quickAction: { kind: 'add-furniture', furnitureType: 'sink-vanity', x: bathPos.x, y: bathPos.y },
    });
  }

  // 6. Multi-floor house missing stairs
  if (
    project.specs.floors > 1 &&
    !furnTypes.has('stairs-straight') &&
    !furnTypes.has('stairs-l') &&
    !furnTypes.has('stairs-spiral')
  ) {
    items.push({
      id: 'missing-stairs',
      severity: 'important',
      title: `Nhà ${project.specs.floors} tầng chưa đặt cầu thang`,
      detail: 'Bổ sung cầu thang lan can kính để bố cục kết nối tầng hợp lý.',
      actionLabel: 'Thêm cầu thang',
      quickAction: { kind: 'add-furniture', furnitureType: 'stairs-straight', x: bounds.centerX + 0.4, y: bounds.centerY },
    });
  }

  // 7. Gate & Fence
  if (!project.specs.hasFence) {
    items.push({
      id: 'missing-fence',
      severity: 'recommended',
      title: 'Nhà chưa bật cổng & tường rào',
      detail: 'Hiển thị hàng rào có trụ cột, đèn trụ và cổng bảo vệ mặt tiền.',
      actionLabel: 'Bật cổng & rào',
      quickAction: { kind: 'enable-spec', key: 'hasFence' },
    });
  }

  // 8. Indoor/Outdoor Plants
  const hasPlant =
    furnTypes.has('plant-monstera') ||
    furnTypes.has('plant-calathea') ||
    furnTypes.has('plant-fern') ||
    furnTypes.has('garden-tree') ||
    furnTypes.has('palm-tree');
  if (!hasPlant) {
    items.push({
      id: 'missing-plants',
      severity: 'nice',
      title: 'Thiếu cây xanh trang trí nội/ngoại thất',
      detail: 'Thêm cây Monstera glTF thật giúp không gian sống sinh động hơn.',
      actionLabel: 'Thêm cây Monstera',
      quickAction: { kind: 'add-furniture', furnitureType: 'plant-monstera', x: livingPos.x + 1.4, y: livingPos.y + 0.8 },
    });
  }

  // 9. Car fit check in yard/garage
  const hasCar =
    furnTypes.has('car-sedan') ||
    furnTypes.has('car-suv') ||
    furnTypes.has('car-pickup') ||
    furnTypes.has('car-mpv');
  if (!hasCar) {
    items.push({
      id: 'missing-car',
      severity: 'nice',
      title: 'Chưa đặt xe ô tô để ướm thử sân/gara',
      detail: 'Đặt xe ô tô tỉ lệ 1:1 ở sân trước để kiểm tra độ rộng cổng & sân đỗ.',
      actionLabel: 'Đặt xe SUV vào sân',
      quickAction: { kind: 'add-furniture', furnitureType: 'car-suv', x: yardPos.x, y: yardPos.y },
    });
  }

  return items;
}
