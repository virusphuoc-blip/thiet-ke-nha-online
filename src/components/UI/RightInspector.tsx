import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Copy,
  FlipHorizontal,
  Home,
  RotateCw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  CAR_COLOR_SWATCHES,
  FLOOR_LAY_PATTERNS,
  FLOOR_MATERIALS,
  FLOOR_MATERIAL_GROUPS,
  FLOOR_TILE_SIZES,
  FURNITURE_COLOR_SWATCHES,
  HOUSE_STYLES,
  ORIENTATIONS,
  ROOM_FUNCTIONS,
  WALL_COLOR_SWATCHES,
  type FloorLayPattern,
  type FloorMaterialGroup,
  type FloorTileSize,
} from '../../constants/app';
import { getCatalogItem } from '../../data/furnitureCatalog';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import type { FloorMaterialId, HouseStyle, OpeningType, Orientation, RoomFunction } from '../../types/floorplan';
import { estimateConstructionCost, formatVnd } from '../../utils/costEstimator';
import { formatArea, formatMeters, polygonArea, wallLength } from '../../utils/geometry';

const OPENING_TYPE_OPTIONS: Array<{ id: OpeningType; label: string }> = [
  { id: 'door-single', label: 'Cửa gỗ 1 cánh' },
  { id: 'door-double', label: 'Cửa chính 2 cánh gỗ' },
  { id: 'door-glass-wood', label: 'Cửa gỗ kính hiện đại' },
  { id: 'door-steel', label: 'Cửa thép vân gỗ' },
  { id: 'door-sliding', label: 'Cửa kính lùa Xingfa' },
  { id: 'door-arch', label: 'Cửa vòm Tân cổ điển' },
  { id: 'window-standard', label: 'Cửa sổ kính tiêu chuẩn' },
  { id: 'window-wide', label: 'Cửa sổ panorama rộng' },
  { id: 'window-arch', label: 'Cửa sổ vòm cổ điển' },
];

export const RightInspector: React.FC = () => {
  const [floorGroup, setFloorGroup] = useState<FloorMaterialGroup>('tile');
  const project = useFloorPlanStore((s) => s.project);
  const selection = useFloorPlanStore((s) => s.selection);

  const updateSpecs = useFloorPlanStore((s) => s.updateSpecs);
  const updateWall = useFloorPlanStore((s) => s.updateWall);
  const updateOpening = useFloorPlanStore((s) => s.updateOpening);
  const updateRoom = useFloorPlanStore((s) => s.updateRoom);
  const applyFloorToAllRooms = useFloorPlanStore((s) => s.applyFloorToAllRooms);
  const updateFurniture = useFloorPlanStore((s) => s.updateFurniture);
  const duplicateFurniture = useFloorPlanStore((s) => s.duplicateFurniture);
  const deleteSelected = useFloorPlanStore((s) => s.deleteSelected);
  const setActiveModal = useFloorPlanStore((s) => s.setActiveModal);

  const costSummary = useMemo(
    () =>
      estimateConstructionCost(
        project.specs,
        project.costSettings,
        project.furniture,
        project.rooms,
      ),
    [project.specs, project.costSettings, project.furniture, project.rooms],
  );

  // DEFAULT PANEL: House Specs + Live Cost Summary
  if (!selection) {
    return (
      <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
          <Home className="h-4 w-4 text-indigo-600" />
          <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
            Thông số ngôi nhà
          </h2>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-3.5 text-xs">
          {/* Quick Specs Controls */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Số tầng (1–5)</span>
                <select
                  value={project.specs.floors}
                  onChange={(e) => updateSpecs({ floors: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-semibold text-slate-800"
                >
                  {[1, 2, 3, 4, 5].map((f) => (
                    <option key={f} value={f}>
                      {f} tầng
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Tổng sàn (m²)</span>
                <input
                  type="number"
                  min={20}
                  max={2500}
                  value={project.specs.totalFloorArea}
                  onChange={(e) =>
                    updateSpecs({ totalFloorArea: Math.max(20, Number(e.target.value)) }, false)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 font-semibold text-slate-800"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Rộng đất (m)</span>
                <input
                  type="number"
                  min={3.5}
                  max={60}
                  step={0.5}
                  value={project.specs.landWidth}
                  onChange={(e) =>
                    updateSpecs({ landWidth: Math.max(3.5, Number(e.target.value)) }, false)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 font-medium"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">Dài đất (m)</span>
                <input
                  type="number"
                  min={6}
                  max={80}
                  step={0.5}
                  value={project.specs.landDepth}
                  onChange={(e) =>
                    updateSpecs({ landDepth: Math.max(6, Number(e.target.value)) }, false)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2 py-1.5 font-medium"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Phong cách kiến trúc</span>
              <select
                value={project.specs.style}
                onChange={(e) => updateSpecs({ style: e.target.value as HouseStyle })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-800"
              >
                {HOUSE_STYLES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">Hướng nhà</span>
              <select
                value={project.specs.orientation}
                onChange={(e) => updateSpecs({ orientation: e.target.value as Orientation })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-800"
              >
                {ORIENTATIONS.map((o) => (
                  <option key={o} value={o}>
                    Hướng {o}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Live Construction Cost Card */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-800 uppercase">
                <Calculator className="h-3.5 w-3.5" />
                Dự toán xây dựng 2026
              </span>
            </div>
            <div className="mt-1 text-lg font-extrabold text-emerald-950">
              {formatVnd(costSummary.totalCost)}
            </div>
            <div className="mt-1 text-[11px] text-emerald-800">
              {project.specs.totalFloorArea} m² sàn • {project.furniture.length} món nội thất
            </div>
            <button
              type="button"
              onClick={() => setActiveModal('cost')}
              className="mt-2.5 w-full rounded-lg bg-emerald-600 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Xem bảng chi tiết & Chỉnh đơn giá
            </button>
            <p className="mt-1.5 text-[10px] leading-snug text-emerald-800/80">
              Chi phí ước tính tham khảo, không phải báo giá thi công.
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
            <p className="font-semibold text-slate-700">Mẹo chỉnh sửa nhanh:</p>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              <li>Bấm vào tường, cửa, phòng hoặc đồ nội thất trong 2D/3D để sửa chi tiết.</li>
              <li>Bật <b>Tường trong suốt</b> ở thanh dưới 3D để nhìn xuyên tường xem nội thất.</li>
            </ul>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-l border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
          <h2 className="text-xs font-bold tracking-wider text-slate-700 uppercase">
            {selection.type === 'wall' && 'Thuộc tính tường'}
            {selection.type === 'opening' && 'Thuộc tính cửa'}
            {selection.type === 'room' && 'Thuộc tính phòng'}
            {selection.type === 'furniture' && 'Thuộc tính nội thất'}
          </h2>
        </div>
        <button
          type="button"
          onClick={deleteSelected}
          title="Xóa đối tượng (Delete)"
          className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {/* WALL INSPECTOR */}
        {selection.type === 'wall' &&
          (() => {
            const wall = project.walls.find((w) => w.id === selection.id);
            if (!wall) return null;
            return (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
                  <span className="text-slate-500">Chiều dài tường</span>
                  <span className="font-mono font-bold text-slate-800">
                    {formatMeters(wallLength(wall))}
                  </span>
                </div>

                <div>
                  <label className="mb-1 flex justify-between font-medium text-slate-700">
                    <span>Chiều cao tường</span>
                    <span className="font-mono">{wall.height.toFixed(2)} m</span>
                  </label>
                  <input
                    type="range"
                    min={2.2}
                    max={4.2}
                    step={0.1}
                    value={wall.height}
                    onChange={(e) =>
                      updateWall(wall.id, { height: Number(e.target.value) }, false)
                    }
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <label className="mb-1 flex justify-between font-medium text-slate-700">
                    <span>Độ dày tường</span>
                    <span className="font-mono">{(wall.thickness * 100).toFixed(0)} cm</span>
                  </label>
                  <input
                    type="range"
                    min={0.1}
                    max={0.35}
                    step={0.02}
                    value={wall.thickness}
                    onChange={(e) =>
                      updateWall(wall.id, { thickness: Number(e.target.value) }, false)
                    }
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between font-medium text-slate-700">
                    <span>Sơn mặt ngoài tường này</span>
                    <input
                      type="color"
                      value={wall.exteriorColor || wall.color}
                      onChange={(e) =>
                        updateWall(wall.id, { exteriorColor: e.target.value }, false)
                      }
                      className="h-5 w-7 cursor-pointer rounded border border-slate-300"
                    />
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {WALL_COLOR_SWATCHES.slice(0, 18).map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.name}
                        onClick={() => updateWall(wall.id, { exteriorColor: c.hex })}
                        className={`h-6 rounded border-2 ${
                          (wall.exteriorColor || wall.color).toLowerCase() === c.hex.toLowerCase()
                            ? 'border-indigo-600'
                            : 'border-slate-200'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between font-medium text-slate-700">
                    <span>Sơn mặt trong tường này</span>
                    <input
                      type="color"
                      value={wall.color}
                      onChange={(e) => updateWall(wall.id, { color: e.target.value }, false)}
                      className="h-5 w-7 cursor-pointer rounded border border-slate-300"
                    />
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {WALL_COLOR_SWATCHES.slice(0, 18).map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.name}
                        onClick={() => updateWall(wall.id, { color: c.hex })}
                        className={`h-6 rounded border-2 ${
                          wall.color.toLowerCase() === c.hex.toLowerCase()
                            ? 'border-indigo-600'
                            : 'border-slate-200'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

        {/* OPENING INSPECTOR (6+ door styles & 3 window styles) */}
        {selection.type === 'opening' &&
          (() => {
            const op = project.openings.find((o) => o.id === selection.id);
            if (!op) return null;
            const isWindow = op.type.startsWith('window');
            return (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Mẫu cửa / cửa sổ</label>
                  <select
                    value={op.type}
                    onChange={(e) => updateOpening(op.id, { type: e.target.value as OpeningType })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
                  >
                    {OPENING_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex justify-between font-medium text-slate-700">
                    <span>Chiều rộng</span>
                    <span className="font-mono">{op.width.toFixed(2)} m</span>
                  </label>
                  <input
                    type="range"
                    min={0.6}
                    max={3.0}
                    step={0.05}
                    value={op.width}
                    onChange={(e) => updateOpening(op.id, { width: Number(e.target.value) }, false)}
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <label className="mb-1 flex justify-between font-medium text-slate-700">
                    <span>Chiều cao</span>
                    <span className="font-mono">{op.height.toFixed(2)} m</span>
                  </label>
                  <input
                    type="range"
                    min={0.6}
                    max={2.6}
                    step={0.05}
                    value={op.height}
                    onChange={(e) =>
                      updateOpening(op.id, { height: Number(e.target.value) }, false)
                    }
                    className="w-full accent-indigo-600"
                  />
                </div>

                {isWindow && (
                  <div>
                    <label className="mb-1 flex justify-between font-medium text-slate-700">
                      <span>Bệ cửa sổ cách sàn</span>
                      <span className="font-mono">{op.sillHeight.toFixed(2)} m</span>
                    </label>
                    <input
                      type="range"
                      min={0.4}
                      max={1.5}
                      step={0.05}
                      value={op.sillHeight}
                      onChange={(e) =>
                        updateOpening(op.id, { sillHeight: Number(e.target.value) }, false)
                      }
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 flex justify-between font-medium text-slate-700">
                    <span>Vị trí dọc tường</span>
                    <span className="font-mono">{Math.round(op.position * 100)}%</span>
                  </label>
                  <input
                    type="range"
                    min={0.1}
                    max={0.9}
                    step={0.02}
                    value={op.position}
                    onChange={(e) =>
                      updateOpening(op.id, { position: Number(e.target.value) }, false)
                    }
                    className="w-full accent-indigo-600"
                  />
                </div>

                {!isWindow && (
                  <button
                    type="button"
                    onClick={() => updateOpening(op.id, { flip: !op.flip })}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 py-2 font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <FlipHorizontal className="h-4 w-4" />
                    Đảo chiều mở cửa
                  </button>
                )}
              </div>
            );
          })()}

        {/* ROOM INSPECTOR (Name, Function, Floor Material, Room Wall Color) */}
        {selection.type === 'room' &&
          (() => {
            const room = project.rooms.find((r) => r.id === selection.id);
            if (!room) return null;
            return (
              <div className="space-y-3.5">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Tên phòng</label>
                  <input
                    type="text"
                    value={room.name}
                    onChange={(e) => updateRoom(room.id, { name: e.target.value }, false)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-slate-700">Chức năng phòng</label>
                  <select
                    value={room.functionType || 'living'}
                    onChange={(e) => {
                      const fn = e.target.value as RoomFunction;
                      const match = ROOM_FUNCTIONS.find((item) => item.id === fn);
                      updateRoom(room.id, {
                        functionType: fn,
                        name: match ? match.name : room.name,
                      });
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
                  >
                    {ROOM_FUNCTIONS.map((rf) => (
                      <option key={rf.id} value={rf.id}>
                        {rf.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-indigo-50 px-3 py-2">
                  <span className="font-medium text-indigo-700">Diện tích sàn</span>
                  <span className="font-mono font-bold text-indigo-950">
                    {formatArea(polygonArea(room.points))}
                  </span>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Lựa chọn sàn nhà (PBR thật)</span>
                    <button
                      type="button"
                      onClick={() =>
                        applyFloorToAllRooms(
                          room.floorMaterial,
                          room.floorTileSize,
                          room.floorLayPattern,
                        )
                      }
                      className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      Áp dụng cả nhà
                    </button>
                  </div>

                  {/* 4 Floor Groups */}
                  <div className="mb-2 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-0.5 text-[10px] font-semibold">
                    {FLOOR_MATERIAL_GROUPS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setFloorGroup(g.id)}
                        className={`rounded-md py-1 transition ${
                          floorGroup === g.id ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                        }`}
                      >
                        {g.name}
                      </button>
                    ))}
                  </div>

                  {/* Tile Size (60x60 / 80x80 / 30x60) */}
                  {floorGroup === 'tile' && (
                    <div className="mb-2">
                      <div className="mb-1 text-[10px] font-medium text-slate-500">Kích thước gạch</div>
                      <div className="flex gap-1">
                        {FLOOR_TILE_SIZES.map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => updateRoom(room.id, { floorTileSize: sz.id as FloorTileSize })}
                            className={`flex-1 rounded border py-1 text-[10px] font-semibold ${
                              (room.floorTileSize ?? '60x60') === sz.id
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                : 'border-slate-200 text-slate-600'
                            }`}
                          >
                            {sz.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Wood Lay Pattern (Straight / Herringbone / Staggered) */}
                  {floorGroup === 'wood' && (
                    <div className="mb-2">
                      <div className="mb-1 text-[10px] font-medium text-slate-500">Kiểu lát gỗ</div>
                      <div className="flex gap-1">
                        {FLOOR_LAY_PATTERNS.map((pat) => (
                          <button
                            key={pat.id}
                            type="button"
                            onClick={() =>
                              updateRoom(room.id, { floorLayPattern: pat.id as FloorLayPattern })
                            }
                            className={`flex-1 rounded border py-1 text-[10px] font-semibold ${
                              (room.floorLayPattern ?? 'straight') === pat.id
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                : 'border-slate-200 text-slate-600'
                            }`}
                          >
                            {pat.id === 'herringbone' ? 'Xương cá' : pat.id === 'staggered' ? 'So le' : 'Thẳng'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-1.5">
                    {FLOOR_MATERIALS.filter((m) => m.group === floorGroup).map((mat) => (
                      <button
                        key={mat.id}
                        type="button"
                        onClick={() =>
                          updateRoom(room.id, { floorMaterial: mat.id as FloorMaterialId })
                        }
                        className={`flex flex-col rounded-lg border p-2 text-left transition ${
                          room.floorMaterial === mat.id
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-4 w-4 shrink-0 rounded border border-black/15"
                            style={{ backgroundColor: mat.previewColor }}
                          />
                          <span className="truncate text-[11px] font-medium">{mat.name}</span>
                        </div>
                        <span className="mt-0.5 text-[10px] text-slate-400">
                          {(mat.pricePerM2 / 1000).toLocaleString('vi-VN')}k đ/m²
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

        {/* FURNITURE INSPECTOR (3 Color/Material Variants + Dimensions + Rotation) */}
        {selection.type === 'furniture' &&
          (() => {
            const item = project.furniture.find((f) => f.id === selection.id);
            if (!item) return null;
            const catalog = getCatalogItem(item.type);
            return (
              <div className="space-y-3.5">
                <div>
                  <label className="mb-1 block font-medium text-slate-700">Tên món đồ</label>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => updateFurniture(item.id, { name: e.target.value }, false)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800"
                  />
                </div>

                {/* Material / Color Variants from Catalog */}
                {catalog && catalog.variants.length > 0 && (
                  <div>
                    <div className="mb-1.5 font-medium text-slate-700">Biến thể màu / chất liệu</div>
                    <div className="space-y-1.5">
                      {catalog.variants.map((v) => {
                        const active = item.color.toLowerCase() === v.color.toLowerCase();
                        return (
                          <button
                            key={v.label}
                            type="button"
                            onClick={() =>
                              updateFurniture(item.id, {
                                color: v.color,
                                secondaryColor: v.secondaryColor ?? item.secondaryColor,
                              })
                            }
                            className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-medium transition ${
                              active
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span
                              className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                              style={{ backgroundColor: v.color }}
                            />
                            <span className="truncate">{v.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1 flex justify-between font-medium text-slate-700">
                    <span>Xoay góc</span>
                    <span className="font-mono">{Math.round(item.rotation)}°</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={355}
                    step={5}
                    value={((item.rotation % 360) + 360) % 360}
                    onChange={(e) =>
                      updateFurniture(item.id, { rotation: Number(e.target.value) }, false)
                    }
                    className="w-full accent-indigo-600"
                  />
                  <div className="mt-1.5 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateFurniture(item.id, { rotation: (item.rotation + 90) % 360 })
                      }
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      +90°
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateFurniture(item.id)}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Nhân bản
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="text-[10px] font-semibold text-slate-500">Rộng (m)</span>
                    <input
                      type="number"
                      min={0.2}
                      max={6}
                      step={0.05}
                      value={item.width}
                      onChange={(e) =>
                        updateFurniture(
                          item.id,
                          { width: Math.max(0.2, Number(e.target.value)) },
                          false,
                        )
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-200 px-2 py-1 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-semibold text-slate-500">Sâu (m)</span>
                    <input
                      type="number"
                      min={0.2}
                      max={6}
                      step={0.05}
                      value={item.depth}
                      onChange={(e) =>
                        updateFurniture(
                          item.id,
                          { depth: Math.max(0.2, Number(e.target.value)) },
                          false,
                        )
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-200 px-2 py-1 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[10px] font-semibold text-slate-500">Cao (m)</span>
                    <input
                      type="number"
                      min={0.05}
                      max={4}
                      step={0.05}
                      value={item.height}
                      onChange={(e) =>
                        updateFurniture(
                          item.id,
                          { height: Math.max(0.05, Number(e.target.value)) },
                          false,
                        )
                      }
                      className="mt-0.5 w-full rounded-lg border border-slate-200 px-2 py-1 font-mono"
                    />
                  </label>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between font-medium text-slate-700">
                    <span>Màu tùy chỉnh</span>
                    <input
                      type="color"
                      value={item.color}
                      onChange={(e) => updateFurniture(item.id, { color: e.target.value }, false)}
                      className="h-5 w-7 cursor-pointer rounded border border-slate-300"
                    />
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {(item.type.startsWith('car-')
                      ? CAR_COLOR_SWATCHES.map((c) => c.hex)
                      : FURNITURE_COLOR_SWATCHES
                    ).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateFurniture(item.id, { color: hex })}
                        className={`h-6 rounded-md border-2 ${
                          item.color.toLowerCase() === hex.toLowerCase()
                            ? 'border-indigo-600'
                            : 'border-slate-200'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}
      </div>
    </aside>
  );
};
