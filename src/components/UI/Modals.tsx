import React, { useEffect } from 'react';
import { FilePlus2, FolderOpen, Home, Keyboard, Save, Trash2, X } from 'lucide-react';
import { HOUSE_TEMPLATES } from '../../data/templates';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';

const SHORTCUTS = [
  { key: 'V', desc: 'Chọn & Di chuyển đối tượng' },
  { key: 'R', desc: 'Vẽ phòng hình chữ nhật' },
  { key: 'W', desc: 'Vẽ từng đoạn tường' },
  { key: 'D', desc: 'Đặt cửa đi lên tường' },
  { key: 'O', desc: 'Đặt cửa sổ lên tường' },
  { key: 'M', desc: 'Đo khoảng cách (mét)' },
  { key: 'Space + Kéo', desc: 'Di chuyển vùng nhìn 2D' },
  { key: 'Ctrl + Z / Y', desc: 'Hoàn tác / Làm lại' },
  { key: 'Delete', desc: 'Xóa đối tượng đang chọn' },
  { key: '1 / 2 / 3', desc: 'Chuyển nhanh 2D / 3D / Chia đôi' },
  { key: 'WASD / Mũi tên', desc: 'Đi bộ tham quan trong chế độ 3D' },
];

export const Modals: React.FC = () => {
  const activeModal = useFloorPlanStore((s) => s.activeModal);
  const savedProjects = useFloorPlanStore((s) => s.savedProjects);
  const toast = useFloorPlanStore((s) => s.toast);

  const setActiveModal = useFloorPlanStore((s) => s.setActiveModal);
  const loadTemplate = useFloorPlanStore((s) => s.loadTemplate);
  const newEmptyProject = useFloorPlanStore((s) => s.newEmptyProject);
  const saveToLibrary = useFloorPlanStore((s) => s.saveToLibrary);
  const loadFromLibrary = useFloorPlanStore((s) => s.loadFromLibrary);
  const removeFromLibrary = useFloorPlanStore((s) => s.removeFromLibrary);
  const clearToast = useFloorPlanStore((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => clearToast(), 3200);
    return () => clearTimeout(timer);
  }, [toast, clearToast]);

  return (
    <>
      {/* Toast notification */}
      {toast && (
        <div
          className={`fixed bottom-12 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-xs font-semibold text-white shadow-xl transition ${
            toast.tone === 'success'
              ? 'bg-emerald-600'
              : toast.tone === 'error'
                ? 'bg-red-600'
                : 'bg-slate-900'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Modal Backdrop */}
      {activeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="relative max-h-[88vh] w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            {/* TEMPLATES MODAL */}
            {activeModal === 'templates' && (
              <div className="flex flex-col">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Home className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">Mẫu nhà có sẵn</h2>
                      <p className="text-xs text-slate-500">
                        Mở ngay mẫu nhà hoàn chỉnh để chỉnh sửa hoặc tạo bản vẽ trống
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="max-h-[68vh] space-y-3 overflow-y-auto p-5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {HOUSE_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => loadTemplate(tpl.id)}
                        className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-400 hover:bg-indigo-50/30 hover:shadow-md"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-700">
                            {tpl.name}
                          </span>
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                            {tpl.areaLabel}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">{tpl.subtitle}</p>
                        <p className="mt-3 text-[11px] font-medium text-slate-600">
                          {tpl.roomsSummary}
                        </p>
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={newEmptyProject}
                      className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30"
                    >
                      <FilePlus2 className="h-7 w-7 text-slate-400" />
                      <span className="mt-2 text-sm font-bold text-slate-800">
                        Bắt đầu từ bản vẽ trống
                      </span>
                      <span className="mt-1 text-xs text-slate-500">
                        Tự vẽ tường, phòng và sắp xếp nội thất theo ý bạn
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SAVED PROJECTS MODAL */}
            {activeModal === 'projects' && (
              <div className="flex flex-col">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                      <FolderOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">Dự án đã lưu trên máy</h2>
                      <p className="text-xs text-slate-500">
                        Dữ liệu lưu cục bộ trên trình duyệt (localStorage), không cần đăng nhập
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="max-h-[68vh] space-y-3 overflow-y-auto p-5">
                  <button
                    type="button"
                    onClick={saveToLibrary}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <Save className="h-4 w-4" />
                    Lưu dự án đang mở vào danh sách
                  </button>

                  {savedProjects.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center">
                      <p className="text-xs font-medium text-slate-600">Chưa có dự án nào được lưu</p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Nhấn nút phía trên để lưu bản thiết kế hiện tại của bạn.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {savedProjects.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-indigo-300"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-slate-900">{item.name}</p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {item.totalArea} m² • {item.roomCount} phòng • {item.furnitureCount} nội thất
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => loadFromLibrary(item.id)}
                              className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                            >
                              Mở
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFromLibrary(item.id)}
                              title="Xóa dự án"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SHORTCUTS MODAL */}
            {activeModal === 'shortcuts' && (
              <div className="flex flex-col">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                      <Keyboard className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">Phím tắt & Thao tác nhanh</h2>
                      <p className="text-xs text-slate-500">
                        Thiết kế mặt bằng nhanh hơn với các phím tắt chuyên nghiệp
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="grid gap-2 p-5 sm:grid-cols-2">
                  {SHORTCUTS.map((s) => (
                    <div
                      key={s.key}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                    >
                      <span className="text-xs text-slate-700">{s.desc}</span>
                      <kbd className="ml-2 shrink-0 rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-slate-800 shadow-2xs ring-1 ring-slate-200">
                        {s.key}
                      </kbd>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
