import type { Orientation } from '../types/floorplan';

export interface FengShuiReport {
  orientation: Orientation;
  angleDeg: number;
  group: 'Đông Tứ Trạch' | 'Tây Tứ Trạch';
  element: string;
  climateNote: string;
  mainDoorAdvice: string;
  kitchenAdvice: string;
  altarAdvice: string;
  bedroomAdvice: string;
  luckyColors: string[];
}

const FENG_SHUI_MAP: Record<Orientation, FengShuiReport> = {
  'Đông': {
    orientation: 'Đông',
    angleDeg: 90,
    group: 'Đông Tứ Trạch',
    element: 'Hành Mộc — Sinh khí buổi sáng',
    climateNote: 'Đón nắng sáng dịu nhẹ, chiều mát mẻ, rất tốt cho sức khỏe và cây xanh.',
    mainDoorAdvice: 'Mở cửa chính lệch nhẹ về Đông Nam để đón vượng khí và gió mát.',
    kitchenAdvice: 'Đặt bếp tọa Tây hoặc Tây Bắc, nhìn về hướng Đông hoặc Đông Nam (Tọa hung hướng cát).',
    altarAdvice: 'Bàn thờ đặt trang trọng ở tầng trên, lưng tựa vững chắc, hướng nhìn ra Đông hoặc Nam.',
    bedroomAdvice: 'Đầu giường quay về Đông hoặc Bắc giúp giấc ngủ sâu, tránh đối diện gương.',
    luckyColors: ['Xanh lá xô thơm', 'Trắng kem', 'Gỗ sồi tự nhiên', 'Xanh ghi Bắc Âu'],
  },
  'Đông Nam': {
    orientation: 'Đông Nam',
    angleDeg: 135,
    group: 'Đông Tứ Trạch',
    element: 'Hành Mộc — Hướng vượng tài bậc nhất VN',
    climateNote: 'Hướng vàng tại Việt Nam: đón gió mát mùa hè, tránh nắng gắt chiều Tây và gió bấc mùa đông.',
    mainDoorAdvice: 'Cửa chính rộng thoáng hướng Đông Nam giúp thu hút tài lộc và lưu thông khí tốt.',
    kitchenAdvice: 'Đặt bếp tọa Tây Bắc hoặc Tây, miệng bếp hướng về Đông Nam hoặc Đông.',
    altarAdvice: 'Bàn thờ nhìn hướng Đông Nam hoặc Nam, tránh đặt sát tường phòng tắm.',
    bedroomAdvice: 'Phòng ngủ chính đặt phía Đông hoặc Bắc, cửa phòng không xung trực tiếp cửa chính.',
    luckyColors: ['Trắng kem ấm', 'Xanh bạc hà', 'Gỗ tếch', 'Be cát sáng'],
  },
  'Nam': {
    orientation: 'Nam',
    angleDeg: 180,
    group: 'Đông Tứ Trạch',
    element: 'Hành Hỏa — Quang minh, hanh thông',
    climateNote: 'Ánh sáng tự nhiên cân bằng cả ngày, đón gió Nam mát lành quanh năm.',
    mainDoorAdvice: 'Cửa chính cân đối giữa mặt tiền, có sảnh đệm và bậc tam cấp vững chãi.',
    kitchenAdvice: 'Bếp tọa Bắc hoặc Tây Bắc, quay mặt về Nam hoặc Đông.',
    altarAdvice: 'Bàn thờ quay hướng Nam hoặc Đông Nam, không gian yên tĩnh, có ánh sáng dịu.',
    bedroomAdvice: 'Bố trí phòng ngủ phía Đông hoặc Đông Nam, tránh đầu giường tựa cửa sổ.',
    luckyColors: ['Kem vani', 'Nâu đất ấm', 'Xanh rêu trầm', 'Gỗ óc chó'],
  },
  'Bắc': {
    orientation: 'Bắc',
    angleDeg: 0,
    group: 'Đông Tứ Trạch',
    element: 'Hành Thủy — Bình an, trí tuệ',
    climateNote: 'Ít nắng gắt trực tiếp; nên mở thêm giếng trời hoặc cửa sổ lớn đón sáng tự nhiên.',
    mainDoorAdvice: 'Tăng cường ánh sáng sảnh chính và dùng tông màu ấm để cân bằng năng lượng.',
    kitchenAdvice: 'Bếp tọa Tây Nam hoặc Đông Bắc, hướng về Bắc hoặc Đông.',
    altarAdvice: 'Bàn thờ hướng Nam hoặc Đông Nam để đón dương khí ấm áp.',
    bedroomAdvice: 'Phòng ngủ dùng sàn gỗ ấm (gỗ sồi / óc chó) giúp cân bằng nhiệt độ.',
    luckyColors: ['Trắng sứ', 'Xanh navy', 'Vàng kem ấm', 'Gỗ sồi'],
  },
  'Tây': {
    orientation: 'Tây',
    angleDeg: 270,
    group: 'Tây Tứ Trạch',
    element: 'Hành Kim — Vững vàng, tích lũy',
    climateNote: 'Có nắng chiều trực tiếp; nên dùng lam gỗ chắn nắng, mái đua rộng và nhiều cây xanh trước sân.',
    mainDoorAdvice: 'Bố trí mái hiên sâu hoặc lam gỗ mặt tiền giúp giảm nhiệt và tăng thẩm mỹ.',
    kitchenAdvice: 'Bếp tọa Đông hoặc Đông Nam, hướng về Tây hoặc Tây Bắc.',
    altarAdvice: 'Bàn thờ hướng Tây Bắc hoặc Tây Nam, giữ không gian thoáng sạch.',
    bedroomAdvice: 'Đặt phòng ngủ về phía sau nhà (hướng Đông) để tránh nóng buổi chiều.',
    luckyColors: ['Trắng sứ', 'Ghi sáng', 'Vàng mật ong', 'Nâu greige'],
  },
  'Tây Bắc': {
    orientation: 'Tây Bắc',
    angleDeg: 315,
    group: 'Tây Tứ Trạch',
    element: 'Hành Kim — Quý nhân phù trợ',
    climateNote: 'Nắng chiều nhẹ vào mùa hè; kết hợp kính cách nhiệt và cây bóng mát sân trước.',
    mainDoorAdvice: 'Cổng và cửa chính hài hòa, nên có trụ cổng chắc chắn và đèn trụ chiếu sáng buổi tối.',
    kitchenAdvice: 'Bếp tọa Đông hoặc Nam, hướng về Tây Bắc hoặc Tây Nam.',
    altarAdvice: 'Bàn thờ hướng Tây Bắc hoặc Đông Bắc, lưng tựa tường chắc chắn.',
    bedroomAdvice: 'Phòng ngủ chính đặt góc Tây Nam hoặc Đông Bắc, dùng rèm 2 lớp cản sáng.',
    luckyColors: ['Trắng ngà', 'Xám xi măng nhạt', 'Vàng kem', 'Đá Marble trắng'],
  },
  'Tây Nam': {
    orientation: 'Tây Nam',
    angleDeg: 225,
    group: 'Tây Tứ Trạch',
    element: 'Hành Thổ — Gia đạo hòa thuận',
    climateNote: 'Ấm áp, nhiều nắng chiều; nên trồng cây cau/xoài phía Tây và chọn mái Thái/Nhật chống nóng.',
    mainDoorAdvice: 'Lối vào lát đá tự nhiên sạch sẽ, thêm bồn hoa và tiểu cảnh nước (hồ cá Koi) điều hòa khí.',
    kitchenAdvice: 'Bếp tọa Đông Nam hoặc Bắc, hướng về Tây Nam hoặc Tây.',
    altarAdvice: 'Bàn thờ hướng Tây Nam hoặc Tây Bắc, tránh nhìn thẳng ra cửa phòng ngủ.',
    bedroomAdvice: 'Đầu giường tựa tường kín, ưu tiên tông màu đất ấm và vật liệu gỗ tự nhiên.',
    luckyColors: ['Be cát sáng', 'Nâu cà phê sữa', 'Cam đất nhẹ', 'Trắng kem'],
  },
  'Đông Bắc': {
    orientation: 'Đông Bắc',
    angleDeg: 45,
    group: 'Tây Tứ Trạch',
    element: 'Hành Thổ — Ổn định, bền vững',
    climateNote: 'Đón nắng sớm nhẹ nhàng, mát mẻ về chiều; chú ý che chắn gió lạnh mùa đông ở miền Bắc.',
    mainDoorAdvice: 'Cửa chính kín gió, dùng cửa gỗ hoặc nhôm kính Xingfa cách âm tốt.',
    kitchenAdvice: 'Bếp tọa Đông Nam hoặc Nam, hướng về Đông Bắc hoặc Tây.',
    altarAdvice: 'Bàn thờ quay hướng Tây Nam hoặc Đông Bắc, bố trí đèn ấm trang nghiêm.',
    bedroomAdvice: 'Ưu tiên sàn gỗ và rèm vải dày tạo sự ấm cúng, yên tĩnh.',
    luckyColors: ['Vàng kem cổ điển', 'Trắng ấm', 'Nâu đất', 'Gỗ sồi sáng'],
  },
};

export function getFengShuiReport(orientation: Orientation): FengShuiReport {
  return FENG_SHUI_MAP[orientation] ?? FENG_SHUI_MAP['Đông Nam'];
}
