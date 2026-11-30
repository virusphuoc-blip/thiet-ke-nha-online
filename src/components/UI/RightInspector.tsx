import React from 'react';
import { Copy, FlipHorizontal2, RotateCw, SlidersHorizontal, Trash2 } from 'lucide-react';
import {
  FLOOR_MATERIALS,
  FURNITURE_COLOR_SWATCHES,
  WALL_COLOR_SWATCHES,
} from '../../constants/app';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import type { OpeningType } from '../../types/floorplan';
import { formatArea, formatMeters, polygonArea, totalFloorArea, wallLength } from '../../utils/geometry';

const OPENING_TYPES: Array<{ id: OpeningType; label: string }> = [
  { id: 'door-single', label: 'Cửa đơn 1 cánh' },
  { id: 'door-double', label: 'Cửa chính 2 cánh' },
  { id: 'door-sliding', label: 'Cửa kính trượt' },
  { id: 'window-standard', label: 'Cửa sổ tiêu chuẩn' },
  { id: 'window-wide', label: 'Cửa sổ rộng' },
];

export const RightInspector: React.FC = () => {
  const project = useFloorPlanStore((s) => s.project);
  const selection = useFloorPlanStore((s) => s.selection);

  const updateWall = useFloorPlanStore((s) => s.updateWall);
  const updateOpening = useFloorPlanStore((s) => s.updateOpening);
  const updateRoom = useFloorPlanStore((s) => s.updateRoom);
  const updateFurniture = useFloorPlanStore((s) => s.updateFurniture);
  const duplicateFurniture = useFloorPlanStore((s) => s.duplicateFurniture);
  const deleteSelected = useFloorPlanStore((s) => s.deleteSelected);

  const selectedWall =
    selection?.type === 'wall' ? project.walls.find((w) => w.id === selection.id) : null;
  const selectedOpening =
    selection?.type === 'opening' ? project.openings.find((o) => o.id === selection.id) : null;
  const selectedRoom =
    selection?.type === 'room' ? project.rooms.find((r) => r.id === selection.id) : null;
  const selectedFurniture =
    selection?.type === 'furniture'
      ? project.furniture.find((f) => f.id === selection.id)
      : null;

  return (
    <aside className="hidden h-full w-68 shrink-0 flex-col border-l border-slate-200 bg-white xl:flex">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <span className="flex items-center gap-2 text-xs font-bold tracking-wide text-slate-800 uppercase">
          <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-600" />
          Thuộc tính
        </span>
        {selection && (
          <button
            type="button"
            onClick={deleteSelected}
            title="Xóa đối tượng đang chọn (Delete)"
            className="flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-600 transition hover:bg-red-100"
          >
            <Trash2 className="h-3 w-3" />
            Xóa
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {/* WALL INSPECTOR */}
        {selectedWall && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-slate-900">Bức tường</p>
              <p className="text-[11px] text-slate-500">
                Chiều dài: <strong className="text-slate-800">{formatMeters(wallLength(selectedWall))}</strong>
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-600">Chiều cao tường</span>
                <span className="font-semibold text-slate-800">{selectedWall.height.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min={1.8}
                max={4.2}
                step={0.1}
                value={selectedWall.height}
                onChange={(e) =>
                  updateWall(selectedWall.id, { height: Number(e.target.value) }, false)
                }
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-600">Độ dày tường</span>
                <span className="font-semibold text-slate-800">
                  {Math.round(selectedWall.thickness * 100)} cm
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.35}
                step={0.02}
                value={selectedWall.thickness}
                onChange={(e) =>
                  updateWall(selectedWall.id, { thickness: Number(e.target.value) }, false)
                }
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-600">Màu sơn tường</span>
              <div className="grid grid-cols-4 gap-2">
                {WALL_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.name}
                    onClick={() => updateWall(selectedWall.id, { color: sw.hex })}
                    className={`h-8 rounded-lg border transition ${
                      selectedWall.color === sw.hex
                        ? 'border-indigo-600 ring-2 ring-indigo-300'
                        : 'border-slate-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* OPENING INSPECTOR */}
        {selectedOpening && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-slate-900">
                {selectedOpening.type.startsWith('window') ? 'Cửa sổ' : 'Cửa đi'}
              </p>
              <p className="text-[11px] text-slate-500">Tự động khoét lỗ trên tường 3D</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600">Loại cửa</label>
              <select
                value={selectedOpening.type}
                onChange={(e) => {
                  const nextType = e.target.value as OpeningType;
                  const isWin = nextType.startsWith('window');
                  updateOpening(selectedOpening.id, {
                    type: nextType,
                    sillHeight: isWin ? Math.max(0.7, selectedOpening.sillHeight) : 0,
                    height: isWin ? 1.35 : 2.1,
                  });
                }}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {OPENING_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-600">Chiều rộng</span>
                <span className="font-semibold text-slate-800">{selectedOpening.width.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={3.0}
                step={0.05}
                value={selectedOpening.width}
                onChange={(e) =>
                  updateOpening(selectedOpening.id, { width: Number(e.target.value) }, false)
                }
                className="w-full accent-indigo-600"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-600">Chiều cao</span>
                <span className="font-semibold text-slate-800">{selectedOpening.height.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={2.5}
                step={0.05}
                value={selectedOpening.height}
                onChange={(e) =>
                  updateOpening(selectedOpening.id, { height: Number(e.target.value) }, false)
                }
                className="w-full accent-indigo-600"
              />
            </div>

            {selectedOpening.type.startsWith('window') ? (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-600">Độ cao bậu cửa sổ</span>
                  <span className="font-semibold text-slate-800">
                    {selectedOpening.sillHeight.toFixed(2)} m
                  </span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={1.6}
                  step={0.05}
                  value={selectedOpening.sillHeight}
                  onChange={(e) =>
                    updateOpening(selectedOpening.id, { sillHeight: Number(e.target.value) }, false)
                  }
                  className="w-full accent-indigo-600"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => updateOpening(selectedOpening.id, { flip: !selectedOpening.flip })}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <FlipHorizontal2 className="h-3.5 w-3.5" />
                Đổi chiều mở cánh cửa
              </button>
            )}

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-slate-600">Vị trí dọc theo tường</span>
                <span className="font-semibold text-slate-800">
                  {Math.round(selectedOpening.position * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.01}
                value={selectedOpening.position}
                onChange={(e) =>
                  updateOpening(selectedOpening.id, { position: Number(e.target.value) }, false)
                }
                className="w-full accent-indigo-600"
              />
            </div>
          </div>
        )}

        {/* ROOM INSPECTOR */}
        {selectedRoom && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold text-slate-900">Thông tin phòng</p>
              <p className="text-[11px] text-slate-500">
                Diện tích: <strong className="text-indigo-600">{formatArea(polygonArea(selectedRoom.points))}</strong>
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600">Tên phòng</label>
              <input
                type="text"
                value={selectedRoom.name}
                onChange={(e) => updateRoom(selectedRoom.id, { name: e.target.value }, false)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-600">Vật liệu lát sàn 3D</span>
              <div className="space-y-1.5">
                {FLOOR_MATERIALS.map((mat) => {
                  const active = selectedRoom.floorMaterial === mat.id;
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => updateRoom(selectedRoom.id, { floorMaterial: mat.id })}
                      className={`flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-50/70'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="h-6 w-6 shrink-0 rounded-md border border-slate-300/70"
                        style={{ backgroundColor: mat.previewColor }}
                      />
                      <span className="text-xs font-medium text-slate-800">{mat.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* FURNITURE INSPECTOR */}
        {selectedFurniture && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-slate-900">{selectedFurniture.name}</p>
                <p className="text-[11px] text-slate-500">
                  {selectedFurniture.width.toFixed(2)} × {selectedFurniture.depth.toFixed(2)} ×{' '}
                  {selectedFurniture.height.toFixed(2)} m
                </p>
              </div>
              <button
                type="button"
                onClick={() => duplicateFurniture(selectedFurniture.id)}
                title="Nhân bản món nội thất"
                className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Copy className="h-3 w-3" />
                Nhân bản
              </button>
            </div>

            {/* Rotation */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600">Góc xoay</span>
                <span className="font-semibold text-slate-800">{selectedFurniture.rotation}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={355}
                step={5}
                value={selectedFurniture.rotation}
                onChange={(e) =>
                  updateFurniture(
                    selectedFurniture.id,
                    { rotation: Number(e.target.value) },
                    false,
                  )
                }
                className="w-full accent-indigo-600"
              />
              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: '-45°', delta: -45 },
                  { label: '+45°', delta: 45 },
                  { label: '+90°', delta: 90 },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() =>
                      updateFurniture(selectedFurniture.id, {
                        rotation: (selectedFurniture.rotation + btn.delta + 360) % 360,
                      })
                    }
                    className="flex items-center justify-center gap-1 rounded-lg bg-slate-100 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <RotateCw className="h-3 w-3" />
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dimensions */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { key: 'width', label: 'Rộng (m)' },
                  { key: 'depth', label: 'Sâu (m)' },
                  { key: 'height', label: 'Cao (m)' },
                ] as const
              ).map(({ key, label }) => (
                <div key={key}>
                  <label className="mb-1 block text-[11px] font-medium text-slate-500">
                    {label}
                  </label>
                  <input
                    type="number"
                    min={0.2}
                    max={6}
                    step={0.05}
                    value={selectedFurniture[key]}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      if (v >= 0.2 && v <= 6) {
                        updateFurniture(selectedFurniture.id, { [key]: v });
                      }
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              ))}
            </div>

            {/* Color picker */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-600">Màu sắc chính</span>
              <div className="grid grid-cols-6 gap-1.5">
                {FURNITURE_COLOR_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateFurniture(selectedFurniture.id, { color: hex })}
                    className={`h-7 rounded-lg border transition ${
                      selectedFurniture.color.toLowerCase() === hex.toLowerCase()
                        ? 'border-indigo-600 ring-2 ring-indigo-300'
                        : 'border-slate-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* EMPTY STATE */}
        {!selection && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
              <p className="text-xs font-bold text-slate-800">Tổng quan ngôi nhà</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200/70">
                  <span className="block text-[10px] text-slate-400">Tổng diện tích</span>
                  <strong className="text-indigo-600">{formatArea(totalFloorArea(project.rooms))}</strong>
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200/70">
                  <span className="block text-[10px] text-slate-400">Số phòng</span>
                  <strong className="text-slate-800">{project.rooms.length} phòng</strong>
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200/70">
                  <span className="block text-[10px] text-slate-400">Số bức tường</span>
                  <strong className="text-slate-800">{project.walls.length} đoạn</strong>
                </div>
                <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200/70">
                  <span className="block text-[10px] text-slate-400">Nội thất</span>
                  <strong className="text-slate-800">{project.furniture.length} món</strong>
                </div>
              </div>
            </div>

            <div className="space-y-2 text-[11px] leading-relaxed text-slate-500">
              <p className="font-semibold text-slate-700">Mẹo thao tác nhanh:</p>
              <ul className="list-disc space-y-1 pl-4">
                <li>Nhấp vào tường, phòng, cửa hoặc nội thất để chỉnh sửa kích thước & màu sắc tại đây.</li>
                <li>Giữ phím <kbd className="rounded bg-slate-100 px-1 font-mono text-[10px]">Space</kbd> + kéo chuột để trượt khung nhìn 2D.</li>
                <li>Chuyển sang chế độ <strong>3D</strong> hoặc <strong>2D + 3D</strong> để xem ngay nhà thật theo thời gian thực.</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
