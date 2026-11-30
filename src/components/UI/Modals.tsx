import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calculator,
  Check,
  Cloud,
  Compass,
  Copy,
  Edit3,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HardDrive,
  History,
  Home,
  Keyboard,
  LayoutGrid,
  LogIn,
  PlusCircle,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ASSET_CREDITS_TEXT,
  COST_TIERS,
  HOUSE_STYLES,
  ORIENTATIONS,
} from '../../constants/app';
import { HOUSE_TEMPLATES } from '../../data/templates';
import {
  exportCostToExcelCsv,
  openPrintableDossier,
} from '../../utils/dossierExport';
import { getFengShuiReport } from '../../utils/fengShui';
import { analyzeMissingItems } from '../../utils/projectAdvisor';

const TEMPLATE_CATEGORIES = [
  { id: 'all', label: 'Tất cả' },
  { id: 'townhouse', label: 'Nhà phố' },
  { id: 'villa', label: 'Biệt thự' },
  { id: 'level4', label: 'Nhà cấp 4' },
  { id: 'garden', label: 'Nhà vườn' },
  { id: 'apartment', label: 'Tối giản' },
] as const;
import { isFirebaseConfigured } from '../../lib/firebase';
import { useAuthStore } from '../../store/useAuthStore';
import { useFloorPlanStore } from '../../store/useFloorPlanStore';
import type { CostTier, HouseStyle, Orientation } from '../../types/floorplan';
import { estimateConstructionCost, formatVnd, formatVndExact } from '../../utils/costEstimator';
import { createDefaultSpecs } from '../../utils/houseGenerator';

/** Crisp architectural elevation thumbnail SVG tailored to each template's roof & floors */
const TemplatePreviewArt: React.FC<{
  floors: number;
  roofType: string;
  accent: string;
  style: string;
}> = ({ floors, roofType, accent, style }) => {
  const f = Math.min(4, Math.max(1, floors));
  const bodyH = 26 + f * 17;
  const baseY = 104;
  const topY = baseY - bodyH;

  const uid = `tpl-${roofType}-${floors}-${accent.replace('#', '')}`;

  return (
    <div
      className="relative flex h-32 w-full items-end justify-center overflow-hidden rounded-t-xl"
      style={{
        background: `linear-gradient(180deg, #5ba4e5 0%, #a8d5f7 48%, #d9e8f5 62%, #64748b 62%, #475569 100%)`,
      }}
    >
      <svg viewBox="0 0 220 116" className="h-full w-full">
        <defs>
          <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5f2ec" />
            <stop offset="100%" stopColor="#dbd5ca" />
          </linearGradient>
          <linearGradient id={`${uid}-side`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#c9c2b6" />
            <stop offset="100%" stopColor="#b0a89b" />
          </linearGradient>
          <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e3a52" />
            <stop offset="50%" stopColor="#3b6e91" />
            <stop offset="100%" stopColor="#16293b" />
          </linearGradient>
          <linearGradient id={`${uid}-roof`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>

        {/* Soft architectural clouds */}
        <ellipse cx="48" cy="22" rx="28" ry="7" fill="#ffffff" opacity="0.45" />
        <ellipse cx="172" cy="18" rx="34" ry="8" fill="#ffffff" opacity="0.5" />

        {/* Ground lawn & stone courtyard with perspective */}
        <rect x="0" y="96" width="220" height="20" fill="#5e7a4f" />
        <polygon points="74,100 146,100 166,116 54,116" fill="#94a3b8" />
        {/* Directional cast shadow from house */}
        <polygon points={`46,${baseY} 174,${baseY} 192,${baseY + 8} 60,${baseY + 8}`} fill="#0f172a" opacity="0.28" />

        {/* 3D Perspective Side Wing (darker shaded side) */}
        <polygon
          points={`156,${topY + 4} 182,${topY + 10} 182,${baseY - 2} 156,${baseY}`}
          fill={`url(#${uid}-side)`}
        />

        {/* Main architectural facade volume */}
        <rect x="46" y={topY} width="112" height={bodyH} fill={`url(#${uid}-wall)`} />
        {/* Vertical wood louver architectural accent */}
        <rect x="136" y={topY + 3} width="16" height={bodyH - 3} fill="#7c5333" opacity="0.82" />
        {/* Stone plinth base */}
        <rect x="44" y={baseY - 5} width="116" height="5" fill="#64748b" />

        {/* Floor slabs, glass railings & shaded Xingfa windows */}
        {Array.from({ length: f }).map((_, i) => {
          const fy = baseY - (i + 1) * (bodyH / f);
          const fh = bodyH / f;
          return (
            <g key={i}>
              <rect x="42" y={fy} width="120" height="3.2" fill="#e2e8f0" />
              <rect x="42" y={fy + 3.2} width="120" height="1.8" fill="#0f172a" opacity="0.22" />
              <rect x="54" y={fy + 6} width="28" height={Math.max(8, fh - 10)} fill={`url(#${uid}-glass)`} stroke="#1e293b" strokeWidth="1.2" />
              <line x1="68" y1={fy + 6} x2="68" y2={fy + 6 + Math.max(8, fh - 10)} stroke="#1e293b" strokeWidth="0.9" />
              <rect x="92" y={fy + 6} width="34" height={Math.max(8, fh - 10)} fill={`url(#${uid}-glass)`} stroke="#1e293b" strokeWidth="1.2" />
              <line x1="109" y1={fy + 6} x2="109" y2={fy + 6 + Math.max(8, fh - 10)} stroke="#1e293b" strokeWidth="0.9" />
            </g>
          );
        })}

        {/* Main walnut entrance door with warm porch shadow */}
        <rect x="98" y={baseY - 17} width="16" height="17" fill="#5c3920" stroke="#2c1a0e" strokeWidth="0.8" />
        <rect x="103" y={baseY - 14} width="6" height="10" fill="#cbd5e1" opacity="0.5" />

        {/* Architectural roof with overhang shadow */}
        {roofType === 'thai' && (
          <polygon points={`36,${topY + 1} 102,${topY - 22} 170,${topY + 1}`} fill={`url(#${uid}-roof)`} />
        )}
        {roofType === 'japanese' && (
          <polygon points={`34,${topY + 1} 66,${topY - 14} 138,${topY - 14} 174,${topY + 1}`} fill={`url(#${uid}-roof)`} />
        )}
        {roofType === 'mansard' && (
          <polygon points={`40,${topY + 1} 52,${topY - 17} 152,${topY - 17} 166,${topY + 1}`} fill={`url(#${uid}-roof)`} />
        )}
        {roofType === 'shed' && (
          <polygon points={`38,${topY - 13} 172,${topY - 1} 172,${topY + 3} 38,${topY + 3}`} fill={`url(#${uid}-roof)`} />
        )}
        {(roofType === 'flat' || roofType === 'metal') && (
          <g>
            <rect x="40" y={topY - 6} width="124" height="6" fill="#cbd5e1" />
            <rect x="40" y={topY - 6} width="124" height="2" fill={accent} />
          </g>
        )}

        {/* Architectural low-contrast landscape foliage */}
        <path d="M12,102 Q18,74 28,84 Q36,70 40,102 Z" fill="#36532c" opacity="0.88" />
        <path d="M182,102 Q190,78 198,86 Q206,74 212,102 Z" fill="#2d4725" opacity="0.88" />
      </svg>
      <span className="absolute top-2 left-2 rounded-full bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-white shadow-2xs backdrop-blur">
        {floors} tầng • {style}
      </span>
    </div>
  );
};

export const Modals: React.FC = () => {
  const activeModal = useFloorPlanStore((s) => s.activeModal);
  const setActiveModal = useFloorPlanStore((s) => s.setActiveModal);

  const project = useFloorPlanStore((s) => s.project);
  const savedProjects = useFloorPlanStore((s) => s.savedProjects);
  const createFromSpecs = useFloorPlanStore((s) => s.createFromSpecs);
  const newEmptyProject = useFloorPlanStore((s) => s.newEmptyProject);
  const loadTemplate = useFloorPlanStore((s) => s.loadTemplate);
  const loadFromLibrary = useFloorPlanStore((s) => s.loadFromLibrary);
  const renameSavedProject = useFloorPlanStore((s) => s.renameSavedProject);
  const duplicateSavedProject = useFloorPlanStore((s) => s.duplicateSavedProject);
  const removeFromLibrary = useFloorPlanStore((s) => s.removeFromLibrary);
  const updateCostSettings = useFloorPlanStore((s) => s.updateCostSettings);
  const setCostTier = useFloorPlanStore((s) => s.setCostTier);

  const user = useAuthStore((s) => s.user);
  const authLoading = useAuthStore((s) => s.loading);
  const authError = useAuthStore((s) => s.error);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const loginWithEmail = useAuthStore((s) => s.loginWithEmail);
  const registerWithEmail = useAuthStore((s) => s.registerWithEmail);
  const clearAuthError = useAuthStore((s) => s.clearError);

  // New Project Spec-first Wizard state
  const [projName, setProjName] = useState('Nhà anh Phước — Lộc Ninh');
  const [projError, setProjError] = useState('');
  const [landWidth, setLandWidth] = useState(8);
  const [landDepth, setLandDepth] = useState(18);
  const [buildingArea, setBuildingArea] = useState(96);
  const [floors, setFloors] = useState(2);
  const [totalFloorArea, setTotalFloorArea] = useState(192);
  const [bedrooms, setBedrooms] = useState(3);
  const [bathrooms, setBathrooms] = useState(2);
  const [style, setStyle] = useState<HouseStyle>('modern');
  const [orientation, setOrientation] = useState<Orientation>('Đông Nam');

  // Template filter state
  const [tplCat, setTplCat] = useState<string>('all');

  // Saved project inline rename state
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [versionLabel, setVersionLabel] = useState('');

  const addFurniture = useFloorPlanStore((s) => s.addFurniture);
  const updateSpecs = useFloorPlanStore((s) => s.updateSpecs);
  const saveProjectVersion = useFloorPlanStore((s) => s.saveProjectVersion);
  const restoreProjectVersion = useFloorPlanStore((s) => s.restoreProjectVersion);
  const deleteProjectVersion = useFloorPlanStore((s) => s.deleteProjectVersion);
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

  const fengShui = useMemo(
    () => getFengShuiReport(project.specs.orientation),
    [project.specs.orientation],
  );

  const advisorItems = useMemo(() => analyzeMissingItems(project), [project]);

  const filteredTemplates = useMemo(() => {
    if (tplCat === 'all') return HOUSE_TEMPLATES;
    return HOUSE_TEMPLATES.filter((t) => t.category === tplCat);
  }, [tplCat]);

  if (!activeModal) return null;

  const handleGenerateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) {
      setProjError('Vui lòng nhập tên dự án trước khi tạo.');
      return;
    }
    setProjError('');
    const landArea = Number((landWidth * landDepth).toFixed(1));
    await createFromSpecs(
      projName.trim(),
      createDefaultSpecs({
        landWidth,
        landDepth,
        landArea,
        buildingArea,
        floors,
        totalFloorArea,
        bedrooms,
        bathrooms,
        style,
        orientation,
      }),
      user?.uid,
    );
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === 'login') {
      await loginWithEmail(email, password);
    } else {
      await registerWithEmail(email, password, displayName);
    }
    if (!useAuthStore.getState().error && useAuthStore.getState().user) {
      setActiveModal(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 backdrop-blur-xs sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= MODAL 1: NEW PROJECT SPEC-FIRST WIZARD ================= */}
        {activeModal === 'new-project' && (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Tạo dự án mới — Tự sinh phối cảnh 3D
                  </h2>
                  <p className="text-xs text-slate-500">
                    Nhập thông số đất và ngôi nhà để tự động tạo phối cảnh 3D ban đầu, sau đó chỉnh sửa tự do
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

            <form onSubmit={(e) => void handleGenerateProject(e)} className="flex-1 overflow-y-auto p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    Tên dự án <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={projName}
                    onChange={(e) => {
                      setProjName(e.target.value);
                      setProjError('');
                    }}
                    placeholder='Ví dụ: "Nhà anh Phước — Lộc Ninh"'
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  {projError && <p className="mt-1 text-xs text-rose-600">{projError}</p>}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Rộng × Dài khu đất (m)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={3.5}
                      max={60}
                      step={0.5}
                      value={landWidth}
                      onChange={(e) => setLandWidth(Math.max(3.5, Number(e.target.value)))}
                      aria-label="Chiều rộng đất"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
                    />
                    <input
                      type="number"
                      min={6}
                      max={80}
                      step={0.5}
                      value={landDepth}
                      onChange={(e) => setLandDepth(Math.max(6, Number(e.target.value)))}
                      aria-label="Chiều dài đất"
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Diện tích đất: <b>{(landWidth * landDepth).toFixed(1)} m²</b>
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Diện tích xây dựng 1 tầng (m²)
                  </label>
                  <input
                    type="number"
                    min={25}
                    max={600}
                    value={buildingArea}
                    onChange={(e) => {
                      const val = Math.max(25, Number(e.target.value));
                      setBuildingArea(val);
                      setTotalFloorArea(val * floors);
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Số tầng (1 – 5 tầng)
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setFloors(n);
                          setTotalFloorArea(buildingArea * n);
                        }}
                        className={`rounded-lg border py-2 text-xs font-bold transition ${
                          floors === n
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {n}T
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Tổng diện tích sàn (m², tự tính — có thể sửa)
                  </label>
                  <input
                    type="number"
                    min={25}
                    max={3000}
                    value={totalFloorArea}
                    onChange={(e) => setTotalFloorArea(Math.max(25, Number(e.target.value)))}
                    className="w-full rounded-xl border border-indigo-200 bg-indigo-50/40 px-3 py-2 text-sm font-bold text-indigo-900"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Số phòng ngủ
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={bedrooms}
                      onChange={(e) => setBedrooms(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Số phòng tắm / WC
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={bathrooms}
                      onChange={(e) => setBathrooms(Math.max(1, Number(e.target.value)))}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Hướng nhà (tùy chọn)
                  </label>
                  <select
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value as Orientation)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium"
                  >
                    {ORIENTATIONS.map((o) => (
                      <option key={o} value={o}>
                        Hướng {o}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Phong cách kiến trúc
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {HOUSE_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStyle(st.id)}
                        className={`rounded-xl border p-2.5 text-left transition ${
                          style === st.id
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-xs'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{st.name}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => newEmptyProject(projName)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Hoặc vẽ từ mặt bằng trống
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
                >
                  <PlusCircle className="h-4 w-4" />
                  Tự sinh phối cảnh 3D ngay
                </button>
              </div>
            </form>
          </>
        )}

        {/* ================= MODAL 2: 22+ HOUSE TEMPLATES GALLERY ================= */}
        {activeModal === 'templates' && (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <LayoutGrid className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Thư viện {HOUSE_TEMPLATES.length} mẫu nhà đẹp 2026
                  </h2>
                  <p className="text-xs text-slate-500">
                    Chọn mẫu yêu thích để mở ngay trong 3D — chỉnh sửa tự do kích thước, mái, cổng, sơn & nội thất
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
              {TEMPLATE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setTplCat(cat.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    tplCat === cat.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredTemplates.map((tpl) => {
                const styleLabel =
                  HOUSE_STYLES.find((s) => s.id === tpl.specs.style)?.name || tpl.specs.style;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => loadTemplate(tpl.id)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md"
                  >
                    <TemplatePreviewArt
                      floors={tpl.specs.floors}
                      roofType={tpl.specs.roofType}
                      accent={tpl.specs.roofColor}
                      style={styleLabel}
                    />
                    <div className="flex flex-1 flex-col p-3">
                      <div className="text-sm font-bold text-slate-900 group-hover:text-indigo-700">
                        {tpl.name}
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                        {tpl.subtitle}
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1 text-[10px] font-semibold text-slate-600">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">
                          {tpl.specs.totalFloorArea} m² sàn
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">
                          {tpl.specs.bedrooms} PN • {tpl.specs.bathrooms} WC
                        </span>
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-emerald-700">
                          ~{tpl.estimatedCostLabel}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
              </div>
            </div>
          </>
        )}

        {/* ================= MODAL 3: MY PROJECTS (CLOUD + LOCAL) ================= */}
        {activeModal === 'projects' && (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <FolderOpen className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Dự án của tôi</h2>
                  <p className="text-xs text-slate-500">
                    {user
                      ? `Đang đồng bộ Cloud Firestore cho ${user.email}`
                      : 'Chế độ khách (lưu trong trình duyệt) — Đăng nhập để đồng bộ nhiều thiết bị'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {savedProjects.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center">
                  <Home className="mx-auto mb-2 h-8 w-8 text-slate-300" />
                  <p className="text-sm font-semibold text-slate-600">Chưa có dự án nào được lưu</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Bấm nút "Lưu" trên thanh công cụ để lưu bản thiết kế kèm ảnh xem trước 3D.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {savedProjects.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs"
                    >
                      {entry.thumbnail ? (
                        <img
                          src={entry.thumbnail}
                          alt={entry.name}
                          className="h-32 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-28 items-center justify-center bg-slate-100 text-slate-400">
                          <Building2 className="h-8 w-8" />
                        </div>
                      )}

                      <div className="flex flex-1 flex-col p-3">
                        {renamingId === entry.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              className="flex-1 rounded-lg border border-indigo-400 px-2 py-1 text-xs font-semibold"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                void renameSavedProject(entry.id, renameDraft, user?.uid);
                                setRenamingId(null);
                              }}
                              className="rounded-lg bg-indigo-600 p-1.5 text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-2">
                            <div className="truncate text-sm font-bold text-slate-900">
                              {entry.name}
                            </div>
                            <span
                              className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                entry.source === 'cloud'
                                  ? 'bg-sky-50 text-sky-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {entry.source === 'cloud' ? (
                                <>
                                  <Cloud className="h-3 w-3" /> Cloud
                                </>
                              ) : (
                                <>
                                  <HardDrive className="h-3 w-3" /> Máy này
                                </>
                              )}
                            </span>
                          </div>
                        )}

                        <div className="mt-1 text-[11px] text-slate-500">
                          {entry.floors} tầng • {entry.totalArea} m² • {entry.roomCount} phòng • Sửa:{' '}
                          {new Date(entry.updatedAt).toLocaleDateString('vi-VN')}
                        </div>

                        <div className="mt-3 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => loadFromLibrary(entry.id)}
                            className="flex-1 rounded-lg bg-indigo-600 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                          >
                            Mở dự án
                          </button>
                          <button
                            type="button"
                            title="Đổi tên"
                            onClick={() => {
                              setRenamingId(entry.id);
                              setRenameDraft(entry.name);
                            }}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Nhân bản"
                            onClick={() => void duplicateSavedProject(entry.id, user?.uid)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Xóa"
                            onClick={() => void removeFromLibrary(entry.id, user?.uid)}
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* ================= MODAL 4: CONSTRUCTION COST ESTIMATOR 2026 ================= */}
        {activeModal === 'cost' && (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <Calculator className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Dự toán chi phí xây dựng Việt Nam 2026
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tự động tính từ tổng diện tích sàn ({project.specs.totalFloorArea} m² •{' '}
                    {project.specs.floors} tầng) & {project.furniture.length} món nội thất
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Tier selector + Editable unit prices */}
              <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
                <div>
                  <div className="mb-1.5 text-xs font-bold text-slate-700">Mức đầu tư</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['economy', 'standard', 'premium'] as CostTier[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setCostTier(t)}
                        className={`rounded-lg py-1.5 text-xs font-bold transition ${
                          project.costSettings.tier === t
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {COST_TIERS.find((item) => item.id === t)?.name ?? t}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block">
                  <span className="text-xs font-bold text-slate-700">
                    Đơn giá phần thô (VNĐ/m²)
                  </span>
                  <input
                    type="number"
                    step={100_000}
                    min={1_000_000}
                    value={project.costSettings.roughUnitPrice}
                    onChange={(e) =>
                      updateCostSettings({ roughUnitPrice: Math.max(1_000_000, Number(e.target.value)) })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm font-bold text-slate-900"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-slate-700">
                    Đơn giá hoàn thiện (VNĐ/m²)
                  </span>
                  <input
                    type="number"
                    step={100_000}
                    min={1_000_000}
                    value={project.costSettings.finishingUnitPrice}
                    onChange={(e) =>
                      updateCostSettings({
                        finishingUnitPrice: Math.max(1_000_000, Number(e.target.value)),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm font-bold text-slate-900"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    exportCostToExcelCsv(project);
                    showToast('Đã xuất bảng dự toán Excel (.csv)', 'success');
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Xuất Excel (.csv)
                </button>
                <button
                  type="button"
                  onClick={() => openPrintableDossier(project, null, null, 'cost-only')}
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  <FileText className="h-4 w-4" />
                  In / Xuất dự toán PDF
                </button>
              </div>
              {/* Total Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 p-4 text-white">
                <div>
                  <div className="text-xs font-medium text-emerald-100">
                    Tổng chi phí xây dựng ước tính
                  </div>
                  <div className="mt-0.5 text-2xl font-extrabold">
                    {formatVnd(costSummary.totalCost)}
                  </div>
                  <div className="text-xs text-emerald-100">
                    ({formatVndExact(costSummary.totalCost)})
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div>
                    Đơn giá tổng hợp:{' '}
                    <b>
                      {formatVnd(
                        project.costSettings.roughUnitPrice +
                          project.costSettings.finishingUnitPrice,
                      )}
                      /m²
                    </b>
                  </div>
                  <div className="mt-0.5 text-emerald-100">
                    Diện tích tính toán: {project.specs.totalFloorArea} m²
                  </div>
                </div>
              </div>

              {/* Detailed 7-Category Breakdown Table */}
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Hạng mục</th>
                      <th className="hidden px-4 py-2.5 sm:table-cell">Chi tiết tính toán</th>
                      <th className="px-4 py-2.5 text-right">Ước tính</th>
                      <th className="px-4 py-2.5 text-right">Tỉ trọng</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {costSummary.rows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-2.5 font-semibold text-slate-900">{row.label}</td>
                        <td className="hidden px-4 py-2.5 text-slate-500 sm:table-cell">
                          {row.note}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-bold text-slate-800">
                          {formatVnd(row.amount)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 font-mono font-bold text-emerald-700">
                            {row.percent}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mandatory Disclaimer */}
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Chi phí ước tính tham khảo, không phải báo giá thi công. Đơn giá thực tế phụ thuộc
                  địa chất nền móng, chủng loại vật tư và nhà thầu tại địa phương.
                </span>
              </div>
            </div>
          </>
        )}

        {/* ================= MODAL 5: FIREBASE AUTH LOGIN / REGISTER ================= */}
        {activeModal === 'auth' && (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <LogIn className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Đăng nhập & Đồng bộ dự án đám mây
                  </h2>
                  <p className="text-xs text-slate-500">
                    Lưu trữ dự án an toàn trên Firebase Firestore, mở trên mọi thiết bị
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearAuthError();
                  setActiveModal(null);
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mx-auto w-full max-w-md space-y-4 p-6">
              {!isFirebaseConfigured && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <b>Chưa cấu hình biến môi trường Firebase (`VITE_FIREBASE_*`):</b> Tính năng đăng
                  nhập đám mây sẽ hoạt động ngay sau khi chủ sở hữu điền cấu hình Firebase Project
                  trên Vercel. Hiện tại bạn vẫn có thể dùng đầy đủ ứng dụng ở chế độ Khách
                  (localStorage).
                </div>
              )}

              {authError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                  {authError}
                </div>
              )}

              <button
                type="button"
                disabled={authLoading}
                onClick={() => void loginWithGoogle()}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-bold text-slate-800 shadow-2xs hover:bg-slate-50 disabled:opacity-50"
              >
                <span>Đăng nhập bằng Google</span>
              </button>

              <div className="flex items-center gap-3 text-xs text-slate-400">
                <div className="h-px flex-1 bg-slate-200" />
                <span>hoặc dùng Email</span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`rounded-lg py-1.5 ${
                    authMode === 'login' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Đăng nhập
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`rounded-lg py-1.5 ${
                    authMode === 'register'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Đăng ký mới
                </button>
              </div>

              <form onSubmit={(e) => void handleAuthSubmit(e)} className="space-y-3">
                {authMode === 'register' && (
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Họ và tên hiển thị"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Địa chỉ email"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {authMode === 'login' ? 'Đăng nhập bằng Email' : 'Tạo tài khoản mới'}
                </button>
              </form>
            </div>
          </>
        )}

        {/* ================= MODAL 6: SHORTCUTS ================= */}
        {activeModal === 'shortcuts' && (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <Keyboard className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Phím tắt & Hướng dẫn nhanh</h2>
                  <p className="text-xs text-slate-500">Thao tác nhanh trên mặt bằng 2D và khung 3D</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-2 p-5 text-xs sm:grid-cols-2">
              {[
                ['V / W / R', 'Chọn / Vẽ tường / Vẽ phòng'],
                ['D / O / M', 'Đặt cửa đi / Cửa sổ / Đo kích thước'],
                ['1 / 2 / 3', 'Chế độ 2D / 3D / Song song 2D+3D'],
                ['Ctrl+Z / Ctrl+Y', 'Hoàn tác / Làm lại'],
                ['Delete', 'Xóa đối tượng đang chọn'],
                ['WASD / Mũi tên', 'Đi bộ tham quan nhà trong 3D'],
              ].map(([k, desc]) => (
                <div
                  key={k}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                >
                  <span className="text-slate-600">{desc}</span>
                  <kbd className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-800 shadow-2xs ring-1 ring-slate-200">
                    {k}
                  </kbd>
                </div>
              ))}
            </div>
            <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-500">
              <strong className="text-slate-700">Nguồn tài sản 3D/PBR/HDRI:</strong> {ASSET_CREDITS_TEXT}
            </div>
          </>
        )}

        {/* ================= MODAL 7: FENG SHUI COMPASS & ADVICE ================= */}
        {activeModal === 'fengshui' && (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    La bàn & Tư vấn Phong thủy nhà ở
                  </h2>
                  <p className="text-xs text-slate-500">
                    Gợi ý hướng cửa chính, bếp, bàn thờ và màu sắc theo hướng nhà
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid flex-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
              <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-5">
                <svg viewBox="0 0 200 200" className="h-48 w-48">
                  <circle cx="100" cy="100" r="90" fill="#ffffff" stroke="#d97706" strokeWidth="3" />
                  <circle cx="100" cy="100" r="74" fill="none" stroke="#fde68a" strokeWidth="1.5" strokeDasharray="4 4" />
                  <text x="100" y="24" textAnchor="middle" fontSize="13" fontWeight="700" fill="#b45309">BẮC (0°)</text>
                  <text x="100" y="186" textAnchor="middle" fontSize="13" fontWeight="700" fill="#b45309">NAM (180°)</text>
                  <text x="176" y="104" textAnchor="middle" fontSize="12" fontWeight="700" fill="#475569">ĐÔNG</text>
                  <text x="24" y="104" textAnchor="middle" fontSize="12" fontWeight="700" fill="#475569">TÂY</text>
                  <g transform={`rotate(${fengShui.angleDeg} 100 100)`}>
                    <polygon points="100,32 108,100 100,92 92,100" fill="#dc2626" />
                    <polygon points="100,168 108,100 100,108 92,100" fill="#334155" />
                    <circle cx="100" cy="100" r="7" fill="#f59e0b" stroke="#ffffff" strokeWidth="2" />
                  </g>
                </svg>
                <div className="mt-3 text-center">
                  <div className="text-sm font-bold text-slate-900">
                    Hướng nhà: {fengShui.orientation} ({fengShui.angleDeg}°)
                  </div>
                  <div className="text-xs font-semibold text-amber-700">
                    {fengShui.group} • {fengShui.element}
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {ORIENTATIONS.map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() => updateSpecs({ orientation: ori as Orientation })}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        project.specs.orientation === ori
                          ? 'bg-amber-600 text-white'
                          : 'bg-white text-slate-700 hover:bg-amber-100'
                      }`}
                    >
                      {ori}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="font-bold text-slate-800">Khí hậu & Nắng gió</div>
                  <p className="mt-1 text-slate-600">{fengShui.climateNote}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="font-bold text-indigo-700">Cửa chính</div>
                  <p className="mt-1 text-slate-600">{fengShui.mainDoorAdvice}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="font-bold text-rose-700">Vị trí Bếp nấu</div>
                  <p className="mt-1 text-slate-600">{fengShui.kitchenAdvice}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="font-bold text-amber-700">Phòng thờ / Bàn thờ</div>
                  <p className="mt-1 text-slate-600">{fengShui.altarAdvice}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="font-bold text-emerald-700">Màu sắc hài hòa gợi ý</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {fengShui.luckyColors.map((c) => (
                      <span
                        key={c}
                        className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= MODAL 8: SMART MISSING-ITEMS ASSISTANT ================= */}
        {activeModal === 'advisor' && (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Trợ lý kiểm tra & gợi ý chi tiết còn thiếu
                  </h2>
                  <p className="text-xs text-slate-500">
                    Bấm trực tiếp vào từng mục để bổ sung nhanh vào căn nhà 3D
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
              {advisorItems.length === 0 ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                  <div className="text-base font-bold text-emerald-800">
                    Thiết kế của bạn đã rất đầy đủ!
                  </div>
                  <p className="mt-1 text-xs text-emerald-700">
                    Nhà đã có đủ giường, sofa, TV, bếp, phòng tắm, máy lạnh, đèn, cây xanh và xe ô tô.
                  </p>
                </div>
              ) : (
                advisorItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            item.severity === 'important'
                              ? 'bg-rose-100 text-rose-700'
                              : item.severity === 'recommended'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-sky-100 text-sky-700'
                          }`}
                        >
                          {item.severity === 'important'
                            ? 'Quan trọng'
                            : item.severity === 'recommended'
                              ? 'Nên có'
                              : 'Gợi ý'}
                        </span>
                        <span className="text-sm font-bold text-slate-900">{item.title}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{item.detail}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.quickAction.kind === 'add-furniture') {
                          addFurniture(
                            item.quickAction.furnitureType,
                            item.quickAction.x,
                            item.quickAction.y,
                          );
                          showToast(`Đã bổ sung: ${item.actionLabel}`, 'success');
                        } else if (item.quickAction.kind === 'enable-spec') {
                          updateSpecs({ [item.quickAction.key]: true });
                          showToast(`Đã bật: ${item.actionLabel}`, 'success');
                        } else {
                          setActiveModal(item.quickAction.modal);
                        }
                      }}
                      className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-violet-700"
                    >
                      + {item.actionLabel}
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* ================= MODAL 9: PROJECT VERSIONS COMPARISON ================= */}
        {activeModal === 'versions' && (
          <>
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <History className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Lưu & So sánh các phiên bản dự án
                  </h2>
                  <p className="text-xs text-slate-500">
                    Lưu nhiều phương án (ví dụ: Mái Thái vs Mái Nhật, Có hồ bơi vs Tiết kiệm) để so sánh chi phí
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={versionLabel}
                  onChange={(e) => setVersionLabel(e.target.value)}
                  placeholder="Tên phương án (vd: Phương án 1 - Mái Nhật có hồ bơi)"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-medium focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    saveProjectVersion(versionLabel);
                    setVersionLabel('');
                  }}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  Lưu phiên bản hiện tại
                </button>
              </div>

              {(project.versions ?? []).length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                  Chưa có phiên bản nào được lưu. Bấm <strong>Lưu phiên bản hiện tại</strong> để tạo mốc so sánh!
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase">
                      <tr>
                        <th className="px-3 py-2.5">Phiên bản</th>
                        <th className="px-3 py-2.5">Tầng / Sàn</th>
                        <th className="px-3 py-2.5">Nội thất</th>
                        <th className="px-3 py-2.5 text-right">Dự toán</th>
                        <th className="px-3 py-2.5 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(project.versions ?? []).map((v) => (
                        <tr key={v.id} className="hover:bg-slate-50">
                          <td className="px-3 py-2.5">
                            <div className="font-bold text-slate-900">{v.label}</div>
                            <div className="text-[10px] text-slate-400">
                              {new Date(v.createdAt).toLocaleString('vi-VN')}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-medium text-slate-700">
                            {v.floors} tầng • {v.totalFloorArea} m²
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{v.furnitureCount} món</td>
                          <td className="px-3 py-2.5 text-right font-bold text-emerald-700">
                            {formatVnd(v.totalCost)}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => restoreProjectVersion(v.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100"
                              >
                                <RotateCcw className="h-3 w-3" /> Mở lại
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteProjectVersion(v.id)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
