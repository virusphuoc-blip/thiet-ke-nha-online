import React, { useMemo, useState } from 'react';
import {
  AppWindow,
  Armchair,
  DoorOpen,
  Grid3x3,
  Hand,
  Hammer,
  LayoutList,
  Magnet,
  MousePointer2,
  PenTool,
  Plus,
  Ruler,
  Search,
  SquareDashed,
  Trash2,
  X,
} from 'lucide-react';
import { FLOOR_MATERIALS } from '../../constants/app';
import { FURNITURE_CATALOG, FURNITURE_CATEGORIES } from '../../data/furnitureCatalog';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import type { FurnitureCategory, ToolType } from '../../types/floorplan';
import { formatArea, getPlanBounds, polygonArea, totalFloorArea } from '../../utils/geometry';

interface LeftSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const TOOLS: Array<{
  id: ToolType;
  label: string;
  shortcut: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'select', label: 'Chọn & Di chuyển', shortcut: 'V', desc: 'Chọn, kéo, xoay, đổi kích thước', icon: MousePointer2 },
  { id: 'room', label: 'Vẽ phòng nhanh', shortcut: 'R', desc: 'Kéo hình chữ nhật tạo phòng + tường', icon: SquareDashed },
  { id: 'wall', label: 'Vẽ tường', shortcut: 'W', desc: 'Kéo thả vẽ từng đoạn tường theo mét', icon: PenTool },
  { id: 'door', label: 'Đặt cửa đi', shortcut: 'D', desc: 'Nhấp lên tường để gắn cửa đi', icon: DoorOpen },
  { id: 'window', label: 'Đặt cửa sổ', shortcut: 'O', desc: 'Nhấp lên tường để gắn cửa sổ', icon: AppWindow },
  { id: 'measure', label: 'Đo kích thước', shortcut: 'M', desc: 'Đo khoảng cách chính xác giữa 2 điểm', icon: Ruler },
  { id: 'pan', label: 'Kéo khung nhìn', shortcut: 'H', desc: 'Di chuyển vùng nhìn mặt bằng', icon: Hand },
];

export const LeftSidebar: React.FC<LeftSidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const [tab, setTab] = useState<'build' | 'furniture' | 'rooms'>('build');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<FurnitureCategory | 'all'>('all');

  const project = useFloorPlanStore((s) => s.project);
  const viewMode = useFloorPlanStore((s) => s.viewMode);
  const activeTool = useFloorPlanStore((s) => s.activeTool);
  const selection = useFloorPlanStore((s) => s.selection);
  const showGrid = useFloorPlanStore((s) => s.showGrid);
  const snapEnabled = useFloorPlanStore((s) => s.snapEnabled);
  const gridStep = useFloorPlanStore((s) => s.gridStep);
  const showDimensions = useFloorPlanStore((s) => s.showDimensions);
  const pendingDropFurnitureType = useFloorPlanStore((s) => s.pendingDropFurnitureType);

  const setActiveTool = useFloorPlanStore((s) => s.setActiveTool);
  const setSelection = useFloorPlanStore((s) => s.setSelection);
  const setShowGrid = useFloorPlanStore((s) => s.setShowGrid);
  const setSnapEnabled = useFloorPlanStore((s) => s.setSnapEnabled);
  const setGridStep = useFloorPlanStore((s) => s.setGridStep);
  const setShowDimensions = useFloorPlanStore((s) => s.setShowDimensions);
  const addFurniture = useFloorPlanStore((s) => s.addFurniture);
  const setPendingDropFurnitureType = useFloorPlanStore((s) => s.setPendingDropFurnitureType);
  const deleteItem = useFloorPlanStore((s) => s.deleteItem);
  const showToast = useFloorPlanStore((s) => s.showToast);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FURNITURE_CATALOG.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  const handleQuickAddFurniture = (catalogType: string, itemName: string) => {
    if (viewMode === '3d') {
      const bounds = getPlanBounds(project.walls, project.rooms);
      addFurniture(catalogType, bounds.centerX, bounds.centerY);
      showToast(`Đã thêm "${itemName}" vào giữa nhà`, 'success');
      onCloseMobile();
    } else {
      setPendingDropFurnitureType(catalogType);
      showToast(`Nhấp lên mặt bằng 2D để đặt "${itemName}" (hoặc kéo thả trực tiếp)`, 'info');
      onCloseMobile();
    }
  };

  const totalArea = totalFloorArea(project.rooms);

  const content = (
    <aside className="flex h-full w-72 flex-col border-r border-slate-200 bg-white">
      {/* Tabs */}
      <div className="flex items-center border-b border-slate-200 px-2 pt-2">
        {(
          [
            { id: 'build', label: 'Xây dựng', icon: Hammer },
            { id: 'furniture', label: 'Nội thất', icon: Armchair },
            { id: 'rooms', label: `Phòng (${project.rooms.length})`, icon: LayoutList },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex flex-1 items-center justify-center gap-1.5 border-b-2 pb-2.5 pt-1.5 text-xs font-semibold transition ${
              tab === id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Đóng thanh công cụ"
          className="mb-1.5 ml-1 rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3">
        {tab === 'build' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Công cụ vẽ mặt bằng 2D
              </p>
              {TOOLS.map((tool) => {
                const Icon = tool.icon;
                const active = activeTool === tool.id && !pendingDropFurnitureType;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      setPendingDropFurnitureType(null);
                      setActiveTool(tool.id);
                      onCloseMobile();
                    }}
                    className={`group flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                      active
                        ? 'border-indigo-200 bg-indigo-50/80 text-indigo-900 shadow-2xs'
                        : 'border-transparent bg-slate-50/60 text-slate-700 hover:border-slate-200 hover:bg-slate-100/70'
                    }`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white text-slate-600 shadow-2xs group-hover:text-indigo-600'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">{tool.label}</span>
                        <kbd className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 ring-1 ring-slate-200">
                          {tool.shortcut}
                        </kbd>
                      </div>
                      <p className="truncate text-[11px] text-slate-500">{tool.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Grid & Snap settings */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
              <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                Lưới & Đo lường
              </p>

              <label className="flex cursor-pointer items-center justify-between text-xs text-slate-700">
                <span className="flex items-center gap-2 font-medium">
                  <Grid3x3 className="h-3.5 w-3.5 text-slate-400" />
                  Hiển thị lưới bản vẽ
                </span>
                <input
                  type="checkbox"
                  checked={showGrid}
                  onChange={(e) => setShowGrid(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between text-xs text-slate-700">
                <span className="flex items-center gap-2 font-medium">
                  <Magnet className="h-3.5 w-3.5 text-slate-400" />
                  Dính lưới tự động
                </span>
                <input
                  type="checkbox"
                  checked={snapEnabled}
                  onChange={(e) => setSnapEnabled(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between text-xs text-slate-700">
                <span className="flex items-center gap-2 font-medium">
                  <Ruler className="h-3.5 w-3.5 text-slate-400" />
                  Hiện kích thước tường
                </span>
                <input
                  type="checkbox"
                  checked={showDimensions}
                  onChange={(e) => setShowDimensions(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-600"
                />
              </label>

              <div className="pt-1">
                <span className="mb-1.5 block text-[11px] font-medium text-slate-500">
                  Bước dính lưới (mét)
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {[0.1, 0.25, 0.5].map((step) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => setGridStep(step)}
                      className={`rounded-lg py-1 text-xs font-semibold transition ${
                        gridStep === step
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {step} m
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'furniture' && (
          <div className="space-y-3">
            {/* Search */}
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm giường, sofa, bàn ăn..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            {/* Category filter pills */}
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setCategory('all')}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  category === 'all'
                    ? 'bg-slate-900 text-white'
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
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    category === cat.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <p className="text-[11px] text-slate-400">
              Kéo thả trực tiếp vào bản vẽ 2D hoặc nhấp dấu + để đặt.
            </p>

            {/* Catalog items */}
            <div className="space-y-1.5">
              {filteredCatalog.map((item) => {
                const isPending = pendingDropFurnitureType === item.type;
                return (
                  <div
                    key={item.type}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/furniture-type', item.type);
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onClick={() => handleQuickAddFurniture(item.type, item.name)}
                    className={`group flex cursor-grab items-center gap-2.5 rounded-xl border p-2.5 transition active:cursor-grabbing ${
                      isPending
                        ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200'
                        : 'border-slate-200/80 bg-white hover:border-indigo-300 hover:bg-indigo-50/30'
                    }`}
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200/80 shadow-2xs"
                      style={{ backgroundColor: item.defaultColor }}
                    >
                      <div
                        className="h-3.5 w-3.5 rounded-xs border border-white/60"
                        style={{ backgroundColor: item.secondaryColor || '#ffffff' }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">{item.name}</p>
                      <p className="text-[11px] font-medium text-slate-500">
                        {item.width.toFixed(2)}m × {item.depth.toFixed(2)}m
                      </p>
                    </div>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                  </div>
                );
              })}

              {filteredCatalog.length === 0 && (
                <p className="py-8 text-center text-xs text-slate-400">
                  Không tìm thấy món nội thất phù hợp.
                </p>
              )}
            </div>
          </div>
        )}

        {tab === 'rooms' && (
          <div className="space-y-3">
            <div className="rounded-xl bg-gradient-to-br from-slate-900 to-indigo-950 p-3.5 text-white shadow-sm">
              <p className="text-[11px] font-medium text-slate-300">Tổng diện tích mặt sàn</p>
              <p className="mt-0.5 text-2xl font-bold tracking-tight">{formatArea(totalArea)}</p>
              <p className="mt-1 text-[11px] text-slate-300">
                {project.rooms.length} phòng • {project.furniture.length} món nội thất
              </p>
            </div>

            {project.rooms.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center">
                <p className="text-xs font-medium text-slate-600">Chưa có phòng nào</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Chọn công cụ Vẽ phòng (R) ở tab Xây dựng để vẽ nhanh phòng đầu tiên.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {project.rooms.map((room) => {
                  const mat = FLOOR_MATERIALS.find((m) => m.id === room.floorMaterial);
                  const area = polygonArea(room.points);
                  const selected = selection?.type === 'room' && selection.id === room.id;
                  return (
                    <div
                      key={room.id}
                      onClick={() => setSelection({ type: 'room', id: room.id })}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 transition ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50/70'
                          : 'border-slate-200/80 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="h-7 w-7 shrink-0 rounded-lg border border-slate-300/60"
                        style={{ backgroundColor: mat?.previewColor || '#e2e8f0' }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800">{room.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatArea(area)} • {mat?.name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteItem({ type: 'room', id: room.id });
                        }}
                        title="Xóa phòng"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden h-full shrink-0 lg:block">{content}</div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative z-10 h-full shadow-2xl">{content}</div>
        </div>
      )}
    </>
  );
};
