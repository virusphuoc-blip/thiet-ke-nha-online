import React, { useMemo, useRef, useState } from 'react';
import {
  Calculator,
  Cloud,
  Compass,
  Download,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HelpCircle,
  History,
  Home,
  Image,
  LayoutGrid,
  LogIn,
  LogOut,
  PlusCircle,
  Redo2,
  Save,
  Share2,
  Sparkles,
  Undo2,
  Upload,
  User,
} from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import type { ViewMode } from '../../types/floorplan';
import { estimateConstructionCost, formatVnd } from '../../utils/costEstimator';
import {
  buildShareLink,
  exportCostToExcelCsv,
  openPrintableDossier,
} from '../../utils/dossierExport';
import {
  captureCurrentThumbnail,
  triggerExport2D,
  triggerExport3D,
} from '../../utils/exportRegistry';
import { analyzeMissingItems } from '../../utils/projectAdvisor';
import { exportProjectJson, isValidProjectData } from '../../utils/storage';

export const TopBar: React.FC = () => {
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const project = useFloorPlanStore((s) => s.project);
  const viewMode = useFloorPlanStore((s) => s.viewMode);
  const pastCount = useFloorPlanStore((s) => s.past.length);
  const futureCount = useFloorPlanStore((s) => s.future.length);
  const cloudSyncing = useFloorPlanStore((s) => s.cloudSyncing);

  const setProjectName = useFloorPlanStore((s) => s.setProjectName);
  const setViewMode = useFloorPlanStore((s) => s.setViewMode);
  const undo = useFloorPlanStore((s) => s.undo);
  const redo = useFloorPlanStore((s) => s.redo);
  const saveToLibrary = useFloorPlanStore((s) => s.saveToLibrary);
  const setActiveModal = useFloorPlanStore((s) => s.setActiveModal);
  const importProject = useFloorPlanStore((s) => s.importProject);
  const showToast = useFloorPlanStore((s) => s.showToast);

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

  const missingCount = useMemo(() => analyzeMissingItems(project).length, [project]);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        if (isValidProjectData(parsed)) {
          importProject(parsed);
        } else {
          showToast('Tệp JSON không đúng định dạng dự án', 'error');
        }
      } catch {
        showToast('Không thể đọc tệp JSON', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-2.5 shadow-2xs sm:px-3">
      {/* Brand + Project Name */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-sm">
          <Home className="h-5 w-5" />
        </div>
        <div className="hidden leading-tight xl:block">
          <div className="text-sm font-bold tracking-tight text-slate-900">Thiết Kế Nhà 3D</div>
          <div className="text-[11px] font-medium text-slate-500">
            {project.specs.floors} tầng • {project.specs.totalFloorArea} m² sàn
          </div>
        </div>
        <input
          type="text"
          value={project.name}
          onChange={(e) => setProjectName(e.target.value)}
          aria-label="Tên dự án"
          className="w-28 truncate rounded-lg border border-transparent bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-200/70 focus:border-indigo-400 focus:bg-white focus:outline-none sm:w-44 sm:text-sm"
        />
      </div>

      {/* Center: 2D / 3D / Split Switcher */}
      <div className="flex shrink-0 items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5">
        {(
          [
            { id: '2d', label: '2D' },
            { id: '3d', label: '3D' },
            { id: 'split', label: '2D + 3D' },
          ] as Array<{ id: ViewMode; label: string }>
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setViewMode(m.id)}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition sm:px-3 ${
              viewMode === m.id
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            } ${m.id === 'split' ? 'hidden md:inline-flex' : ''}`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Right Actions */}
      <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
        {/* New Project (Spec-first Wizard) */}
        <button
          type="button"
          onClick={() => setActiveModal('new-project')}
          className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          title="Tạo dự án mới từ thông số đất và nhà"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Dự án mới</span>
        </button>

        {/* Templates (32+) */}
        <button
          type="button"
          onClick={() => setActiveModal('templates')}
          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          title="Kho 32+ mẫu nhà đẹp 2026"
        >
          <LayoutGrid className="h-3.5 w-3.5 text-indigo-600" />
          <span className="hidden lg:inline">Mẫu nhà</span>
        </button>

        {/* Feng Shui Compass */}
        <button
          type="button"
          onClick={() => setActiveModal('fengshui')}
          className="hidden items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 md:flex"
          title="La bàn & Gợi ý Phong thủy theo hướng nhà"
        >
          <Compass className="h-3.5 w-3.5 text-amber-600" />
          <span className="hidden xl:inline">Phong thủy</span>
        </button>

        {/* Smart Missing-Items Assistant */}
        <button
          type="button"
          onClick={() => setActiveModal('advisor')}
          className="relative flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2 py-1.5 text-xs font-semibold text-violet-800 hover:bg-violet-100"
          title="Trợ lý kiểm tra & gợi ý chi tiết còn thiếu"
        >
          <Sparkles className="h-3.5 w-3.5 text-violet-600" />
          <span className="hidden lg:inline">Trợ lý</span>
          {missingCount > 0 && (
            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-bold text-white">
              {missingCount}
            </span>
          )}
        </button>

        {/* Cost Estimator pill */}
        <button
          type="button"
          onClick={() => setActiveModal('cost')}
          className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
          title="Xem chi tiết dự toán chi phí xây dựng"
        >
          <Calculator className="h-3.5 w-3.5 text-emerald-600" />
          <span className="hidden md:inline">{formatVnd(costSummary.totalCost)}</span>
        </button>

        {/* Undo / Redo */}
        <div className="hidden items-center rounded-lg border border-slate-200 bg-white sm:flex">
          <button
            type="button"
            onClick={undo}
            disabled={pastCount === 0}
            title="Hoàn tác (Ctrl+Z)"
            className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <div className="h-4 w-px bg-slate-200" />
          <button
            type="button"
            onClick={redo}
            disabled={futureCount === 0}
            title="Làm lại (Ctrl+Y)"
            className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* My Projects */}
        <button
          type="button"
          onClick={() => setActiveModal('projects')}
          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          title="Dự án của tôi"
        >
          <FolderOpen className="h-3.5 w-3.5 text-amber-600" />
          <span className="hidden xl:inline">Dự án</span>
        </button>

        {/* Save */}
        <button
          type="button"
          onClick={() => void saveToLibrary(user?.uid)}
          disabled={cloudSyncing}
          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          title={user ? 'Lưu lên Cloud Firestore' : 'Lưu vào trình duyệt'}
        >
          {user ? <Cloud className="h-3.5 w-3.5 text-sky-600" /> : <Save className="h-3.5 w-3.5" />}
          <span className="hidden xl:inline">{cloudSyncing ? 'Đang lưu...' : 'Lưu'}</span>
        </button>

        {/* Export Menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setExportMenuOpen((v) => !v)}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            title="Xuất ảnh PNG / Xuất-nhập JSON"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          {exportMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setExportMenuOpen(false)} />
              <div className="absolute right-0 z-50 mt-1.5 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    const preview3d = captureCurrentThumbnail();
                    openPrintableDossier(project, preview3d, null, 'full');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-left text-xs font-bold text-indigo-800 hover:bg-indigo-100"
                >
                  <FileText className="h-4 w-4 text-indigo-600" />
                  Xuất Hồ sơ thiết kế đầy đủ (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    exportCostToExcelCsv(project);
                    showToast('Đã tải xuống bảng dự toán Excel (.csv)', 'success');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  Xuất Dự toán ra Excel (.csv)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    const link = buildShareLink(project);
                    if (navigator.clipboard) {
                      void navigator.clipboard.writeText(link);
                      showToast('Đã sao chép liên kết chia sẻ thiết kế!', 'success');
                    } else {
                      window.prompt('Sao chép liên kết chia sẻ:', link);
                    }
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Share2 className="h-4 w-4 text-sky-600" />
                  Sao chép link chia sẻ thiết kế
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    setActiveModal('versions');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <History className="h-4 w-4 text-amber-600" />
                  So sánh các phiên bản dự án
                </button>
                <div className="my-1 h-px bg-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    if (!triggerExport2D()) {
                      showToast('Chuyển sang chế độ 2D hoặc 2D+3D để xuất ảnh 2D', 'info');
                    }
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Image className="h-4 w-4 text-indigo-600" />
                  Xuất ảnh mặt bằng 2D (PNG)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    if (!triggerExport3D()) {
                      showToast('Chuyển sang chế độ 3D hoặc 2D+3D để xuất ảnh 3D', 'info');
                    }
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Image className="h-4 w-4 text-emerald-600" />
                  Xuất ảnh phối cảnh 3D (PNG)
                </button>
                <div className="my-1 h-px bg-slate-100" />
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    exportProjectJson(project);
                    showToast('Đã tải xuống tệp dự án JSON', 'success');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Download className="h-4 w-4 text-slate-500" />
                  Xuất tệp dự án (.json)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Upload className="h-4 w-4 text-slate-500" />
                  Nhập tệp dự án (.json)
                </button>
              </div>
            </>
          )}
        </div>

        {/* Account / Auth button */}
        {user ? (
          <button
            type="button"
            onClick={() => void logout()}
            className="flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            title={`Đang đăng nhập: ${user.email || user.displayName} (Bấm để đăng xuất)`}
          >
            <User className="h-3.5 w-3.5" />
            <span className="hidden max-w-[85px] truncate sm:inline">
              {user.displayName || user.email?.split('@')[0]}
            </span>
            <LogOut className="h-3 w-3 opacity-70" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActiveModal('auth')}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            title="Đăng nhập Google / Email để đồng bộ dự án lên đám mây"
          >
            <LogIn className="h-3.5 w-3.5 text-indigo-600" />
            <span className="hidden sm:inline">Đăng nhập</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveModal('shortcuts')}
          title="Phím tắt & hướng dẫn"
          className="hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 sm:inline-flex"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleImportFile}
        />
      </div>
    </header>
  );
};
