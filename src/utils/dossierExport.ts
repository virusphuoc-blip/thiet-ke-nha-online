import {
  APP_VERSION,
  ASSET_CREDITS_TEXT,
  COPYRIGHT_TEXT,
  FLOOR_MATERIALS,
  GATE_STYLES,
  HOUSE_STYLES,
  ROOF_STYLES,
} from '../constants/app';
import { getCatalogItem } from '../data/furnitureCatalog';
import type { ProjectData } from '../types/floorplan';
import { estimateConstructionCost, formatVnd, formatVndExact } from './costEstimator';
import { getFengShuiReport } from './fengShui';
import { polygonArea } from './geometry';

/** Export Construction + Furniture + Appliances Cost Estimate to Excel-compatible CSV (UTF-8 BOM) */
export function exportCostToExcelCsv(project: ProjectData): void {
  const cost = estimateConstructionCost(
    project.specs,
    project.costSettings,
    project.furniture,
    project.rooms,
  );
  const rows: string[][] = [
    ['DỰ TOÁN CHI PHÍ XÂY DỰNG & NỘI THẤT 2026', '', '', ''],
    ['Tên dự án', project.name, 'Tổng diện tích sàn (m²)', String(project.specs.totalFloorArea)],
    ['Số tầng', String(project.specs.floors), 'Diện tích đất (m²)', String(project.specs.landArea)],
    ['Đơn giá phần thô (VNĐ/m²)', String(project.costSettings.roughUnitPrice), 'Đơn giá hoàn thiện (VNĐ/m²)', String(project.costSettings.finishingUnitPrice)],
    ['', '', '', ''],
    ['Hạng mục', 'Chi tiết', 'Số tiền (VNĐ)', 'Tỉ trọng (%)'],
    ...cost.rows.map((r) => [r.label, r.note, String(r.amount), `${r.percent}%`]),
    ['TỔNG CỘNG ƯỚC TÍNH', '', String(cost.totalCost), '100%'],
    ['', '', '', ''],
    ['DANH SÁCH NỘI THẤT & THIẾT BỊ ĐIỆN', 'Nhóm', 'Kích thước (m)', 'Đơn giá ước tính (VNĐ)'],
    ...project.furniture.map((f) => {
      const cat = getCatalogItem(f.type);
      return [
        f.name,
        f.category,
        `${f.width} × ${f.depth} × ${f.height}`,
        String(cat?.estimatedPriceVnd ?? 0),
      ];
    }),
    ['', '', '', ''],
    ['Lưu ý', 'Chi phí ước tính tham khảo, không phải báo giá thi công.', '', ''],
  ];

  const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safe = project.name.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'du-toan';
  a.href = url;
  a.download = `du-toan-${safe}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Generate clean technical Front Elevation & Cross-Section SVG for the Architectural Dossier */
function buildElevationSvg(project: ProjectData): string {
  const floors = Math.max(1, Math.min(5, project.specs.floors));
  const w = 360;
  const floorH = 34;
  const totalH = floors * floorH;
  const baseY = 195;
  const topY = baseY - totalH;
  const roofType = project.specs.roofType;

  let roofSvg = `<rect x="52" y="${topY - 12}" width="256" height="12" fill="${project.specs.roofColor}" stroke="#1e293b" stroke-width="1.5"/>`;
  if (roofType === 'thai' || roofType === 'japanese') {
    roofSvg = `<polygon points="40,${topY} 180,${topY - 40} 320,${topY}" fill="${project.specs.roofColor}" stroke="#1e293b" stroke-width="1.5"/>`;
  } else if (roofType === 'shed') {
    roofSvg = `<polygon points="44,${topY} 316,${topY - 30} 316,${topY}" fill="${project.specs.roofColor}" stroke="#1e293b" stroke-width="1.5"/>`;
  } else if (roofType === 'mansard') {
    roofSvg = `<polygon points="48,${topY} 72,${topY - 34} 288,${topY - 34} 312,${topY}" fill="${project.specs.roofColor}" stroke="#1e293b" stroke-width="1.5"/>`;
  }

  const windowsSvg = Array.from({ length: floors })
    .map((_, f) => {
      const fy = baseY - (f + 1) * floorH;
      return `
        <line x1="56" y1="${fy}" x2="304" y2="${fy}" stroke="#94a3b8" stroke-width="1"/>
        <rect x="78" y="${fy + 8}" width="44" height="18" fill="#dbeafe" stroke="#1e293b" stroke-width="1"/>
        <rect x="238" y="${fy + 8}" width="44" height="18" fill="#dbeafe" stroke="#1e293b" stroke-width="1"/>
        ${f === 0 ? `<rect x="160" y="${fy + 6}" width="40" height="28" fill="#8d6240" stroke="#1e293b" stroke-width="1.2"/>` : `<rect x="152" y="${fy + 8}" width="56" height="18" fill="#dbeafe" stroke="#1e293b" stroke-width="1"/>`}
        <text x="314" y="${fy + 20}" font-size="9" fill="#475569">Tầng ${f + 1} (+${((f + 1) * 2.9).toFixed(1)}m)</text>
      `;
    })
    .join('');

  return `<svg viewBox="0 0 ${w + 60} 225" width="100%" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;">
    <line x1="20" y1="${baseY}" x2="390" y2="${baseY}" stroke="#0f172a" stroke-width="2"/>
    <rect x="56" y="${topY}" width="248" height="${totalH}" fill="${project.specs.exteriorWallColor}" stroke="#1e293b" stroke-width="1.5"/>
    ${roofSvg}
    ${windowsSvg}
    <text x="180" y="214" text-anchor="middle" font-size="10" font-weight="600" fill="#334155">MẶT ĐỨNG KIẾN TRÚC — Rộng ${project.specs.landWidth}m × ${floors} tầng</text>
  </svg>`;
}

/**
 * Opens a complete, print-ready Vietnamese Architectural Design Dossier (Hồ sơ thiết kế nhà đầy đủ)
 * that can be printed or saved directly to PDF via the browser's Print dialog.
 */
export function openPrintableDossier(
  project: ProjectData,
  preview3DDataUrl?: string | null,
  preview2DDataUrl?: string | null,
  mode: 'full' | '2d-only' | 'cost-only' = 'full',
): void {
  const cost = estimateConstructionCost(
    project.specs,
    project.costSettings,
    project.furniture,
    project.rooms,
  );
  const fengShui = getFengShuiReport(project.specs.orientation);
  const styleName = HOUSE_STYLES.find((s) => s.id === project.specs.style)?.name ?? project.specs.style;
  const roofName = ROOF_STYLES.find((r) => r.id === project.specs.roofType)?.name ?? project.specs.roofType;
  const gateName = GATE_STYLES.find((g) => g.id === project.specs.gateType)?.name ?? project.specs.gateType;

  const win = window.open('', '_blank', 'width=1024,height=840');
  if (!win) return;

  const roomRows = project.rooms
    .map((r) => {
      const mat = FLOOR_MATERIALS.find((m) => m.id === r.floorMaterial);
      const area = polygonArea(r.points);
      return `<tr>
        <td>${r.name}</td>
        <td>${area.toFixed(1)} m²</td>
        <td>${mat?.name ?? r.floorMaterial}</td>
        <td>${formatVndExact(area * (mat?.pricePerM2 ?? 420_000))}</td>
      </tr>`;
    })
    .join('');

  const furnRows = project.furniture
    .map((f) => {
      const cat = getCatalogItem(f.type);
      return `<tr>
        <td>${f.name}</td>
        <td>${f.category}</td>
        <td>${f.width.toFixed(2)} × ${f.depth.toFixed(2)} × ${f.height.toFixed(2)} m</td>
        <td style="text-align:right">${formatVndExact(cat?.estimatedPriceVnd ?? 0)}</td>
      </tr>`;
    })
    .join('');

  const costRows = cost.rows
    .map(
      (r) => `<tr>
        <td><strong>${r.label}</strong></td>
        <td>${r.note}</td>
        <td style="text-align:right"><strong>${formatVnd(r.amount)}</strong> (${formatVndExact(r.amount)})</td>
        <td style="text-align:right">${r.percent}%</td>
      </tr>`,
    )
    .join('');

  const html = `<!doctype html>
  <html lang="vi">
  <head>
    <meta charset="utf-8" />
    <title>Hồ sơ thiết kế — ${project.name}</title>
    <style>
      body { font-family: "Be Vietnam Pro", system-ui, sans-serif; color: #0f172a; margin: 28px; line-height: 1.5; }
      h1 { font-size: 22px; margin: 0 0 4px; color: #1e1b4b; }
      h2 { font-size: 15px; margin: 20px 0 8px; padding-bottom: 4px; border-bottom: 2px solid #4f46e5; color: #1e293b; }
      .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 12px 0; }
      .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; }
      .card .k { font-size: 11px; color: #64748b; }
      .card .v { font-size: 15px; font-weight: 700; color: #0f172a; margin-top: 2px; }
      table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
      th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
      th { background: #f1f5f9; font-weight: 700; }
      .img-box { margin: 10px 0; text-align: center; }
      .img-box img { max-width: 100%; max-height: 360px; border: 1px solid #cbd5e1; border-radius: 8px; }
      .disclaimer { margin-top: 12px; padding: 10px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; font-size: 12px; color: #92400e; }
      .toolbar { display: flex; gap: 10px; margin-bottom: 16px; }
      .btn { background: #4f46e5; color: #fff; border: none; border-radius: 8px; padding: 8px 16px; font-weight: 600; cursor: pointer; }
      @media print { .toolbar { display: none; } body { margin: 12mm; } }
    </style>
  </head>
  <body>
    <div class="toolbar">
      <button class="btn" onclick="window.print()">In / Lưu thành PDF</button>
    </div>
    <h1>HỒ SƠ THIẾT KẾ KIẾN TRÚC & DỰ TOÁN — ${project.name}</h1>
    <div style="font-size:12px;color:#64748b">Xuất từ Thiết Kế Nhà 3D v${APP_VERSION} • Ngày ${new Date().toLocaleDateString('vi-VN')}</div>

    <div class="meta-grid">
      <div class="card"><div class="k">Diện tích đất</div><div class="v">${project.specs.landArea} m² (${project.specs.landWidth}×${project.specs.landDepth}m)</div></div>
      <div class="card"><div class="k">Tổng diện tích sàn</div><div class="v">${project.specs.totalFloorArea} m² (${project.specs.floors} tầng)</div></div>
      <div class="card"><div class="k">Phong cách & Mái</div><div class="v">${styleName} • ${roofName}</div></div>
      <div class="card"><div class="k">Tổng dự toán 2026</div><div class="v" style="color:#047857">${formatVnd(cost.totalCost)}</div></div>
    </div>

    ${mode !== 'cost-only' && preview3DDataUrl ? `<h2>1. Phối cảnh 3D kiến trúc</h2><div class="img-box"><img src="${preview3DDataUrl}" alt="Phối cảnh 3D"/></div>` : ''}
    ${mode !== 'cost-only' && preview2DDataUrl ? `<h2>2. Bản vẽ mặt bằng 2D</h2><div class="img-box"><img src="${preview2DDataUrl}" alt="Mặt bằng 2D"/></div>` : ''}
    ${mode === 'full' ? `<h2>3. Mặt đứng & Thông số kiến trúc</h2>${buildElevationSvg(project)}
      <p style="font-size:12px">Cổng: <strong>${gateName}</strong> • Hướng nhà: <strong>${project.specs.orientation}</strong> (${fengShui.group}) • Bếp gợi ý: ${fengShui.kitchenAdvice}</p>
      <h2>4. Bảng thống kê phòng & Vật liệu sàn</h2>
      <table><thead><tr><th>Tên phòng</th><th>Diện tích</th><th>Vật liệu sàn</th><th>Ước tính vật liệu sàn</th></tr></thead><tbody>${roomRows}</tbody></table>
      <h2>5. Danh mục nội thất & thiết bị (${project.furniture.length} món)</h2>
      <table><thead><tr><th>Tên thiết bị / Nội thất</th><th>Nhóm</th><th>Kích thước (R×S×C)</th><th style="text-align:right">Đơn giá ước tính</th></tr></thead><tbody>${furnRows}</tbody></table>
    ` : ''}

    ${mode !== '2d-only' ? `<h2>${mode === 'cost-only' ? '1' : '6'}. Bảng dự toán chi phí xây dựng & nội thất 2026</h2>
      <table>
        <thead><tr><th>Hạng mục</th><th>Chi tiết</th><th style="text-align:right">Ước tính</th><th style="text-align:right">Tỉ trọng</th></tr></thead>
        <tbody>${costRows}
          <tr style="background:#ecfdf5"><td colspan="2"><strong>TỔNG CHI PHÍ ƯỚC TÍNH</strong></td><td style="text-align:right"><strong>${formatVnd(cost.totalCost)}</strong> (${formatVndExact(cost.totalCost)})</td><td style="text-align:right"><strong>100%</strong></td></tr>
        </tbody>
      </table>
      <div class="disclaimer"><strong>Lưu ý:</strong> Chi phí ước tính tham khảo, không phải báo giá thi công.</div>
    ` : ''}

    <div style="margin-top:24px;font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:8px;">
      ${COPYRIGHT_TEXT} • ${ASSET_CREDITS_TEXT}
    </div>
  </body>
  </html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

/** Encode project into a shareable URL hash (#share=...) */
export function buildShareLink(project: ProjectData): string {
  const minimal: Omit<ProjectData, 'thumbnail' | 'versions'> = {
    id: project.id,
    name: project.name,
    updatedAt: project.updatedAt,
    specs: project.specs,
    costSettings: project.costSettings,
    walls: project.walls,
    openings: project.openings,
    rooms: project.rooms,
    furniture: project.furniture,
  };
  const json = JSON.stringify(minimal);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const encoded = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${window.location.origin}${window.location.pathname}#share=${encoded}`;
}

export function parseShareLinkFromHash(): ProjectData | null {
  try {
    const hash = window.location.hash;
    if (!hash.startsWith('#share=')) return null;
    const raw = hash.slice(7).replace(/-/g, '+').replace(/_/g, '/');
    const pad = raw.length % 4 === 0 ? '' : '='.repeat(4 - (raw.length % 4));
    const binary = atob(raw + pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as ProjectData;
    if (parsed && Array.isArray(parsed.walls) && Array.isArray(parsed.rooms)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
