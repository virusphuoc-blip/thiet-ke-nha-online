import React, { useMemo, useState } from 'react';
import {
  Armchair,
  DoorOpen,
  Grid,
  Hand,
  Home,
  Layers,
  Magnet,
  MousePointer2,
  PaintBucket,
  PenTool,
  Plus,
  Ruler,
  Search,
  Square,
  SquareSplitHorizontal,
} from 'lucide-react';
import {
  FLOOR_LAY_PATTERNS,
  FLOOR_MATERIALS,
  FLOOR_MATERIAL_GROUPS,
  FLOOR_TILE_SIZES,
  GATE_COLORS,
  GATE_STYLES,
  ROOF_COLORS,
  ROOF_STYLES,
  WALL_COLOR_SWATCHES,
  type FloorLayPattern,
  type FloorMaterialGroup,
  type FloorTileSize,
} from '../../constants/app';
import { FURNITURE_CATALOG, FURNITURE_CATEGORIES } from '../../data/furnitureCatalog';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import type { FloorMaterialId, FurnitureCategory, ToolType } from '../../types/floorplan';
import { formatArea, getPlanBounds, polygonArea, totalFloorArea } from '../../utils/geometry';

type SidebarTab = 'build' | 'furniture' | 'exterior' | 'rooms';

const DRAW_TOOLS: Array<{
  id: ToolType;
  label: string;
  shortcut: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'select', label: 'Chọn & Sửa', shortcut: 'V', desc: 'Chọn tường, phòng, di chuyển đồ', icon: MousePointer2 },
  { id: 'wall', label: 'Vẽ tường', shortcut: 'W', desc: 'Kéo thả tạo tường mới (mét)', icon: PenTool },
  { id: 'room', label: 'Vẽ phòng', shortcut: 'R', desc: 'Kéo hình chữ nhật tạo phòng', icon: Square },
  { id: 'door', label: 'Đặt cửa đi', shortcut: 'D', desc: 'Bấm lên tường để khoét cửa', icon: DoorOpen },
  { id: 'window', label: 'Đặt cửa sổ', shortcut: 'O', desc: 'Bấm lên tường để khoét cửa sổ', icon: SquareSplitHorizontal },
  { id: 'measure', label: 'Đo kích thước', shortcut: 'M', desc: 'Đo khoảng cách giữa 2 điểm', icon: Ruler },
  { id: 'pan', label: 'Kéo mặt bằng', shortcut: 'H', desc: 'Di chuyển khung nhìn 2D', icon: Hand },
];

export const LeftSidebar: React.FC = () => {
  const [tab, setTab] = useState<SidebarTab>('exterior');
  const [category, setCategory] = useState<FurnitureCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [paintSide, setPaintSide] = useState<'exterior' | 'interior'>('exterior');
  const [floorGroup, setFloorGroup] = useState<FloorMaterialGroup>('tile');
  const [floorTileSize, setFloorTileSize] = useState<FloorTileSize>('60x60');
  const [floorLayPattern, setFloorLayPattern] = useState<FloorLayPattern>('straight');

  const project = useFloorPlanStore((s) => s.project);
  const activeTool = useFloorPlanStore((s) => s.activeTool);
  const selection = useFloorPlanStore((s) => s.selection);
  const showGrid = useFloorPlanStore((s) => s.showGrid);
  const snapEnabled = useFloorPlanStore((s) => s.snapEnabled);
  const showDimensions = useFloorPlanStore((s) => s.showDimensions);
  const gridStep = useFloorPlanStore((s) => s.gridStep);

  const setActiveTool = useFloorPlanStore((s) => s.setActiveTool);
  const setSelection = useFloorPlanStore((s) => s.setSelection);
  const setShowGrid = useFloorPlanStore((s) => s.setShowGrid);
  const setSnapEnabled = useFloorPlanStore((s) => s.setSnapEnabled);
  const setShowDimensions = useFloorPlanStore((s) => s.setShowDimensions);
  const setGridStep = useFloorPlanStore((s) => s.setGridStep);
  const addFurniture = useFloorPlanStore((s) => s.addFurniture);
  const updateSpecs = useFloorPlanStore((s) => s.updateSpecs);
  const applyPaintToAllWalls = useFloorPlanStore((s) => s.applyPaintToAllWalls);
  const applyFloorToAllRooms = useFloorPlanStore((s) => s.applyFloorToAllRooms);
  const updateRoom = useFloorPlanStore((s) => s.updateRoom);
  const showToast = useFloorPlanStore((s) => s.showToast);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FURNITURE_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, search]);

  const totalArea = useMemo(() => totalFloorArea(project.rooms), [project.rooms]);

  const handleQuickAddFurniture = (
    catalogType: string,
    variantColors?: { color: string; secondaryColor?: string },
  ) => {
    const bounds = getPlanBounds(project.walls, project.rooms);
    const offset = (project.furniture.length % 5) * 0.28 - 0.56;
    const added = addFurniture(
      catalogType,
      bounds.centerX + offset,
      bounds.centerY + offset,
      variantColors,
    );
    if (added) {
      showToast(`Đã thêm "${added.name}" — xem ngay trong 3D`, 'success');
    }
  };

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-slate-200 bg-white">
      {/* 4 Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/80 p-1">
        {(
          [
            { id: 'exterior', label: 'Ngoại thất', icon: Home },
            { id: 'furniture', label: 'Nội thất', icon: Armchair },
            { id: 'build', label: 'Vẽ 2D', icon: PenTool },
            { id: 'rooms', label: `Phòng`, icon: Layers },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-semibold transition ${
              tab === id
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: EXTERIOR LIBRARY (Roofs, Gates, Fence, 24+ Wall Paints) */}
      {tab === 'exterior' && (
        <div className="flex-1 space-y-4 overflow-y-auto p-3">
          {/* 6 Roof Styles */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Kiểu mái (6 mẫu)
              </h3>
              <span className="text-[10px] font-medium text-indigo-600">Xem ngay 3D</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {ROOF_STYLES.map((roof) => {
                const active = project.specs.roofType === roof.id;
                return (
                  <button
                    key={roof.id}
                    type="button"
                    onClick={() => updateSpecs({ roofType: roof.id })}
                    className={`rounded-lg border p-2 text-left transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/80 text-indigo-900 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold">{roof.name}</div>
                    <div className="text-[10px] text-slate-500">{roof.desc}</div>
                  </button>
                );
              })}
            </div>
            <div className="mt-2">
              <div className="mb-1 text-[11px] font-medium text-slate-500">Màu ngói / mái</div>
              <div className="flex flex-wrap items-center gap-1.5">
                {ROOF_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    onClick={() => updateSpecs({ roofColor: c.hex })}
                    className={`h-6 w-6 rounded-full border-2 transition ${
                      project.specs.roofColor.toLowerCase() === c.hex.toLowerCase()
                        ? 'scale-110 border-indigo-600'
                        : 'border-slate-200'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Chọn màu mái tự do"
                  value={project.specs.roofColor}
                  onChange={(e) => updateSpecs({ roofColor: e.target.value }, false)}
                  className="h-6 w-6 cursor-pointer rounded-full border border-slate-300 p-0"
                />
              </div>
            </div>
          </div>

          {/* v4 Extended Exterior: Pool, Garage, Canopy, Rooftop, Skylight */}
          <div className="border-t border-slate-100 pt-3">
            <h3 className="mb-2 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              Ngoại thất mở rộng (v4)
            </h3>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              {(
                [
                  { key: 'hasPool', label: 'Hồ bơi sân vườn' },
                  { key: 'hasGarage', label: 'Gara / Nhà xe' },
                  { key: 'hasPatioCanopy', label: 'Mái che sân' },
                  { key: 'hasRooftopTerrace', label: 'Sân thượng' },
                  { key: 'hasSkylight', label: 'Giếng trời kính' },
                ] as const
              ).map((opt) => {
                const enabled = Boolean(project.specs[opt.key]);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => updateSpecs({ [opt.key]: !enabled })}
                    className={`rounded-lg border px-2 py-1.5 text-left font-semibold transition ${
                      enabled
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {enabled ? '✓ ' : '+ '}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* v4 Floor Materials Library (4 groups, tile size, wood pattern, apply whole house / selected room / yard) */}
          <div className="border-t border-slate-100 pt-3">
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Vật liệu sàn nhà (PBR)
              </h3>
              <span className="text-[10px] font-medium text-emerald-700">
                {selection?.type === 'room' ? 'Phòng đang chọn' : 'Cả nhà'}
              </span>
            </div>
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
            {floorGroup === 'tile' && (
              <div className="mb-2 flex items-center gap-1">
                {FLOOR_TILE_SIZES.map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => setFloorTileSize(sz.id)}
                    className={`flex-1 rounded border py-1 text-[10px] font-semibold ${
                      floorTileSize === sz.id
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            )}
            {floorGroup === 'wood' && (
              <div className="mb-2 flex items-center gap-1">
                {FLOOR_LAY_PATTERNS.map((pat) => (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => setFloorLayPattern(pat.id)}
                    className={`flex-1 rounded border py-1 text-[10px] font-semibold ${
                      floorLayPattern === pat.id
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {pat.id === 'herringbone' ? 'Xương cá' : pat.id === 'staggered' ? 'So le' : 'Thẳng'}
                  </button>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-1.5">
              {FLOOR_MATERIALS.filter((m) => m.group === floorGroup).map((mat) => (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => {
                    if (floorGroup === 'outdoor') {
                      updateSpecs({ yardMaterial: mat.id as FloorMaterialId });
                      showToast(`Đã đổi vật liệu sân thành "${mat.name}"`, 'success');
                    } else if (selection?.type === 'room') {
                      updateRoom(selection.id, {
                        floorMaterial: mat.id as FloorMaterialId,
                        floorTileSize,
                        floorLayPattern,
                      });
                      showToast(`Đã lát "${mat.name}" cho phòng đang chọn`, 'success');
                    } else {
                      applyFloorToAllRooms(mat.id as FloorMaterialId, floorTileSize, floorLayPattern);
                    }
                  }}
                  className="flex flex-col rounded-lg border border-slate-200 bg-white p-1.5 text-left transition hover:border-indigo-400 hover:bg-indigo-50/40"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-4 w-4 shrink-0 rounded border border-black/15"
                      style={{ backgroundColor: mat.previewColor }}
                    />
                    <span className="truncate text-[10px] font-semibold text-slate-800">
                      {mat.name}
                    </span>
                  </div>
                  <span className="mt-0.5 text-[9px] text-slate-400">
                    {(mat.pricePerM2 / 1000).toLocaleString('vi-VN')}k / m²
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* 8 Gate Styles */}
          <div className="border-t border-slate-100 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Mẫu cổng & Tường rào ({GATE_STYLES.length} mẫu)
              </h3>
              <label className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={project.specs.hasFence}
                  onChange={(e) => updateSpecs({ hasFence: e.target.checked })}
                  className="accent-indigo-600"
                />
                Hiện rào
              </label>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {GATE_STYLES.map((gate) => {
                const active = project.specs.gateType === gate.id;
                return (
                  <button
                    key={gate.id}
                    type="button"
                    onClick={() => updateSpecs({ gateType: gate.id, hasFence: true })}
                    className={`rounded-lg border p-2 text-left transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/80 text-indigo-900 shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold">{gate.name}</div>
                    <div className="text-[10px] text-slate-500">{gate.desc}</div>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {GATE_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  onClick={() => updateSpecs({ gateColor: c.hex })}
                  className={`h-6 w-6 rounded-full border-2 transition ${
                    project.specs.gateColor.toLowerCase() === c.hex.toLowerCase()
                      ? 'scale-110 border-indigo-600'
                      : 'border-slate-200'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
              <input
                type="color"
                aria-label="Chọn màu cổng tự do"
                value={project.specs.gateColor}
                onChange={(e) => updateSpecs({ gateColor: e.target.value }, false)}
                className="h-6 w-6 cursor-pointer rounded-full border border-slate-300 p-0"
              />
            </div>
          </div>

          {/* 24+ Wall Paint Palette (Exterior / Interior) */}
          <div className="border-t border-slate-100 pt-3">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-1 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <PaintBucket className="h-3.5 w-3.5" />
                Sơn tường (24+ màu)
              </h3>
            </div>
            <div className="mb-2 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setPaintSide('exterior')}
                className={`rounded-md py-1 transition ${
                  paintSide === 'exterior' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Sơn ngoài trời
              </button>
              <button
                type="button"
                onClick={() => setPaintSide('interior')}
                className={`rounded-md py-1 transition ${
                  paintSide === 'interior' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                }`}
              >
                Sơn nội thất
              </button>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {WALL_COLOR_SWATCHES.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  onClick={() => applyPaintToAllWalls(c.hex, paintSide)}
                  className="h-7 w-full rounded-md border border-slate-300/80 shadow-2xs transition hover:scale-105"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs">
              <span className="font-medium text-slate-600">Chọn màu tự do</span>
              <input
                type="color"
                aria-label="Chọn màu sơn tự do"
                value={project.specs.exteriorWallColor}
                onChange={(e) => applyPaintToAllWalls(e.target.value, paintSide)}
                className="h-6 w-10 cursor-pointer rounded border border-slate-300"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FURNITURE CATALOG (36 items / 6 groups + 3 variants each) */}
      {tab === 'furniture' && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="space-y-2 border-b border-slate-100 p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm sofa, giường, cây cảnh, đèn..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-2.5 pl-8 text-xs text-slate-800 focus:border-indigo-400 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setCategory('all')}
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${
                  category === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Tất cả ({FURNITURE_CATALOG.length})
              </button>
              {FURNITURE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition ${
                    category === cat.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 space-y-2 overflow-y-auto p-2.5">
            {filteredCatalog.map((item) => (
              <div
                key={item.type}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('application/x-furniture-type', item.type);
                  e.dataTransfer.effectAllowed = 'copy';
                }}
                className="rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-indigo-300 hover:shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-800">{item.name}</div>
                    <div className="text-[10px] text-slate-500">
                      {item.width.toFixed(1)}×{item.depth.toFixed(1)}m • ~
                      {(item.estimatedPriceVnd / 1_000_000).toFixed(1)} tr
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleQuickAddFurniture(item.type)}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white"
                    title="Thêm vào bản vẽ"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* 3 Color / Material Variants */}
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="text-[10px] text-slate-400">Biến thể:</span>
                  {item.variants.map((v) => (
                    <button
                      key={v.label}
                      type="button"
                      title={`Thêm mẫu: ${v.label}`}
                      onClick={() =>
                        handleQuickAddFurniture(item.type, {
                          color: v.color,
                          secondaryColor: v.secondaryColor,
                        })
                      }
                      className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-600 hover:border-indigo-400 hover:bg-indigo-50"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/15"
                        style={{ backgroundColor: v.color }}
                      />
                      <span className="max-w-[52px] truncate">{v.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: 2D BUILD TOOLS */}
      {tab === 'build' && (
        <div className="flex-1 space-y-4 overflow-y-auto p-3">
          <div>
            <h3 className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Công cụ vẽ mặt bằng 2D
            </h3>
            <div className="space-y-1.5">
              {DRAW_TOOLS.map((tool) => {
                const Icon = tool.icon;
                const active = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveTool(tool.id)}
                    className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/80 text-indigo-900 shadow-2xs'
                        : 'border-slate-200/80 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">{tool.label}</span>
                        <kbd className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                          {tool.shortcut}
                        </kbd>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{tool.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <h3 className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Lưới & Bắt dính
            </h3>
            <div className="space-y-2 text-xs text-slate-700">
              <label className="flex cursor-pointer items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2">
                <span className="flex items-center gap-2 font-medium">
                  <Grid className="h-3.5 w-3.5 text-slate-500" />
                  Hiển thị lưới
                </span>
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={(e) => setShowGrid(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2">
                <span className="flex items-center gap-2 font-medium">
                  <Magnet className="h-3.5 w-3.5 text-slate-500" />
                  Bắt dính lưới
                </span>
                <input
                  type="checkbox"
                  checked={snapEnabled}
                  onChange={(e) => setSnapEnabled(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2">
                <span className="flex items-center gap-2 font-medium">
                  <Ruler className="h-3.5 w-3.5 text-slate-500" />
                  Hiện kích thước tường
                </span>
                <input
                  type="checkbox"
                  checked={showDimensions}
                  onChange={(e) => setShowDimensions(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>

              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2">
                <span className="font-medium">Bước lưới</span>
                <select
                  value={gridStep}
                  onChange={(e) => setGridStep(Number(e.target.value))}
                  className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-700"
                >
                  <option value={0.1}>0.10 m</option>
                  <option value={0.25}>0.25 m</option>
                  <option value={0.5}>0.50 m</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ROOMS LIST */}
      {tab === 'rooms' && (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="border-b border-slate-100 bg-indigo-50/60 p-3">
            <div className="text-[11px] font-medium text-indigo-700">Diện tích các phòng tầng 1</div>
            <div className="mt-0.5 text-xl font-bold text-indigo-950">{formatArea(totalArea)}</div>
            <div className="mt-1 text-[11px] text-slate-500">
              {project.rooms.length} phòng • {project.specs.floors} tầng ({project.specs.totalFloorArea} m² sàn)
            </div>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
            {project.rooms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                Chưa có phòng nào. Chọn công cụ Vẽ phòng hoặc chọn Mẫu nhà.
              </div>
            ) : (
              project.rooms.map((room) => {
                const area = polygonArea(room.points);
                const selected = selection?.type === 'room' && selection.id === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelection({ type: 'room', id: room.id })}
                    className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold">{room.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Bấm để đổi tên, chức năng, sàn, sơn
                      </div>
                    </div>
                    <span className="ml-2 shrink-0 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      {formatArea(area)}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
