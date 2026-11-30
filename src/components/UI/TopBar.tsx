import React, { useRef, useState } from 'react';
import {
  Box,
  Columns2,
  Download,
  FolderOpen,
  HelpCircle,
  Home,
  Image,
  LayoutGrid,
  Menu,
  Redo2,
  Save,
  Square,
  Undo2,
  Upload,
} from 'lucide-react';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import { triggerExport2D, triggerExport3D } from '../../utils/exportRegistry';
import { formatArea, totalFloorArea } from '../../utils/geometry';
import { exportProjectJson, isValidProjectData } from '../../utils/storage';

interface TopBarProps {
  onToggleMobileSidebar: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onToggleMobileSidebar }) => {
  const project = useFloorPlanStore((s) => s.project);
  const viewMode = useFloorPlanStore((s) => s.viewMode);
  const pastCount = useFloorPlanStore((s) => s.past.length);
  const futureCount = useFloorPlanStore((s) => s.future.length);

  const setViewMode = useFloorPlanStore((s) => s.setViewMode);
  const setProjectName = useFloorPlanStore((s) => s.setProjectName);
  const undo = useFloorPlanStore((s) => s.undo);
  const redo = useFloorPlanStore((s) => s.redo);
  const setActiveModal = useFloorPlanStore((s) => s.setActiveModal);
  const saveToLibrary = useFloorPlanStore((s) => s.saveToLibrary);
  const importProject = useFloorPlanStore((s) => s.importProject);
  const showToast = useFloorPlanStore((s) => s.showToast);

  const [exportOpen, setExportOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalArea = totalFloorArea(project.rooms);

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        if (isValidProjectData(parsed)) {
          importProject(parsed);
        } else {
          showToast('File JSON không đúng định dạng dự án thiết kế nhà', 'error');
        }
      } catch {
        showToast('Không thể đọc file JSON này', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
    setExportOpen(false);
  };

  const handleExport2D = () => {
    setExportOpen(false);
    if (viewMode === '3d') {
      setViewMode('2d');
      setTimeout(() => triggerExport2D(), 250);
    } else {
      triggerExport2D();
    }
  };

  const handleExport3D = () => {
    setExportOpen(false);
    if (viewMode === '2d') {
      setViewMode('3d');
      setTimeout(() => triggerExport3D(), 550);
    } else {
      triggerExport3D();
    }
  };

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 shadow-2xs">
      {/* Left: Mobile menu + Brand + Project Name */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          aria-label="Mở thanh công cụ"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sky-400 shadow-xs">
            <Home className="h-4.5 w-4.5" />
          </div>
          <div className="hidden leading-tight sm:block">
            <span className="block text-sm font-bold tracking-tight text-slate-900">
              Thiết Kế Nhà 3D
            </span>
          </div>
        </div>

        <div className="mx-1 hidden h-5 w-px bg-slate-200 md:block" />

        <input
          type="text"
          value={project.name}
          onChange={(e) => setProjectName(e.target.value)}
          aria-label="Tên dự án"
          className="w-32 truncate rounded-lg border border-transparent bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 transition hover:border-slate-200 focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-44 md:w-52"
        />

        <span className="hidden rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 xl:inline-flex">
          Tổng: {formatArea(totalArea)}
        </span>
      </div>

      {/* Center: 2D / 3D / Split Switcher */}
      <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-0.5">
        <button
          type="button"
          onClick={() => setViewMode('2d')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            viewMode === '2d'
              ? 'bg-white text-indigo-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Square className="h-3.5 w-3.5" />
          <span>2D</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('3d')}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            viewMode === '3d'
              ? 'bg-white text-indigo-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Box className="h-3.5 w-3.5" />
          <span>3D</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('split')}
          className={`hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition md:flex ${
            viewMode === 'split'
              ? 'bg-white text-indigo-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Columns2 className="h-3.5 w-3.5" />
          <span>2D + 3D</span>
        </button>
      </div>

      {/* Right: Undo/Redo + Templates + Projects + Export + Help */}
      <div className="flex items-center gap-1">
        <div className="hidden items-center gap-0.5 sm:flex">
          <button
            type="button"
            onClick={undo}
            disabled={pastCount === 0}
            title="Hoàn tác (Ctrl+Z)"
            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={futureCount === 0}
            title="Làm lại (Ctrl+Y)"
            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 disabled:opacity-35"
          >
            <Redo2 className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setActiveModal('templates')}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700"
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Mẫu nhà</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveModal('projects')}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Dự án</span>
        </button>

        <button
          type="button"
          onClick={saveToLibrary}
          title="Lưu nhanh dự án hiện tại"
          className="hidden items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 sm:flex"
        >
          <Save className="h-3.5 w-3.5" />
          <span className="hidden lg:inline">Lưu</span>
        </button>

        {/* Export / Import dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setExportOpen((o) => !o)}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Xuất</span>
          </button>

          {exportOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setExportOpen(false)}
              />
              <div className="absolute right-0 z-50 mt-1.5 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={handleExport2D}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Image className="h-4 w-4 text-indigo-600" />
                  Xuất ảnh mặt bằng 2D (PNG)
                </button>
                <button
                  type="button"
                  onClick={handleExport3D}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Box className="h-4 w-4 text-emerald-600" />
                  Xuất ảnh phối cảnh 3D (PNG)
                </button>
                <div className="my-1 h-px bg-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    exportProjectJson(project);
                    showToast('Đã xuất file dự án JSON', 'success');
                    setExportOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Download className="h-4 w-4 text-slate-500" />
                  Xuất file dự án (.JSON)
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Upload className="h-4 w-4 text-slate-500" />
                  Nhập file dự án (.JSON)
                </button>
              </div>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />
        </div>

        <button
          type="button"
          onClick={() => setActiveModal('shortcuts')}
          title="Phím tắt & Hướng dẫn"
          className="hidden rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 sm:flex"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
