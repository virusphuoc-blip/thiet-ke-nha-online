import type { FurnitureItem } from '../../types/floorplan';

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

/**
 * Draws detailed architectural top-down 2D representation of each furniture item.
 * Local space: centered at (0, 0), width = w, depth = d (pixels).
 * Front of item faces +Y (downward in local space), back faces -Y.
 */
export function drawFurniture2D(
  ctx: CanvasRenderingContext2D,
  item: FurnitureItem,
  scale: number,
  isSelected: boolean,
): void {
  const w = item.width * scale;
  const d = item.depth * scale;
  const hw = w / 2;
  const hd = d / 2;
  const primary = item.color;
  const secondary = item.secondaryColor || '#e2e8f0';

  ctx.save();
  ctx.translate(item.x * scale, item.y * scale);
  ctx.rotate((item.rotation * Math.PI) / 180);

  // Subtle drop shadow
  if (item.type !== 'rug') {
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
  }

  ctx.lineWidth = Math.max(1, scale * 0.022);
  ctx.strokeStyle = isSelected ? '#4f46e5' : '#334155';

  switch (item.type) {
    case 'bed-double':
    case 'bed-king':
    case 'bed-single': {
      // Frame
      roundedRect(ctx, -hw, -hd, w, d, 4);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();

      // Headboard
      ctx.fillStyle = primary;
      ctx.fillRect(-hw, -hd, w, d * 0.08);
      ctx.strokeRect(-hw, -hd, w, d * 0.08);

      // Mattress
      const pad = Math.min(w, d) * 0.04;
      roundedRect(ctx, -hw + pad, -hd + d * 0.08, w - pad * 2, d * 0.88, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.stroke();

      // Blanket / Duvet (lower 58%)
      roundedRect(ctx, -hw + pad, -hd + d * 0.38, w - pad * 2, d * 0.58, 3);
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.stroke();

      // Blanket fold line
      ctx.beginPath();
      ctx.moveTo(-hw + pad, -hd + d * 0.45);
      ctx.lineTo(hw - pad, -hd + d * 0.45);
      ctx.stroke();

      // Pillows
      const pillowCount = item.type === 'bed-single' ? 1 : 2;
      const pw = (w - pad * 4) / pillowCount - (pillowCount > 1 ? 4 : 0);
      const ph = d * 0.19;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < pillowCount; i++) {
        const px =
          pillowCount === 1
            ? -pw / 2
            : -hw + pad * 2 + i * (pw + 8);
        roundedRect(ctx, px, -hd + d * 0.13, pw, ph, 5);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'sofa-3':
    case 'armchair': {
      const armW = Math.min(w * 0.14, scale * 0.18);
      const backD = d * 0.24;
      // Base
      roundedRect(ctx, -hw, -hd, w, d, 6);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();

      // Seat cushions
      const seats = item.type === 'armchair' ? 1 : 3;
      const innerW = w - armW * 2;
      const seatW = innerW / seats;
      ctx.fillStyle = secondary;
      for (let i = 0; i < seats; i++) {
        roundedRect(
          ctx,
          -hw + armW + i * seatW + 1.5,
          -hd + backD + 1.5,
          seatW - 3,
          d - backD - 3,
          4,
        );
        ctx.fill();
        ctx.stroke();
      }

      // Backrest
      roundedRect(ctx, -hw + 1, -hd + 1, w - 2, backD, 4);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.stroke();

      // Armrests
      roundedRect(ctx, -hw + 1, -hd + 1, armW, d - 2, 4);
      ctx.fill();
      ctx.stroke();
      roundedRect(ctx, hw - armW - 1, -hd + 1, armW, d - 2, 4);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'sofa-l': {
      const mainD = d * 0.52;
      const chaiseW = w * 0.38;
      // L-shape path
      ctx.beginPath();
      ctx.moveTo(-hw, -hd);
      ctx.lineTo(hw, -hd);
      ctx.lineTo(hw, hd);
      ctx.lineTo(hw - chaiseW, hd);
      ctx.lineTo(hw - chaiseW, -hd + mainD);
      ctx.lineTo(-hw, -hd + mainD);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();

      // Backrest strip
      ctx.fillStyle = secondary;
      ctx.fillRect(-hw + 2, -hd + 2, w - 4, mainD * 0.28);
      ctx.strokeRect(-hw + 2, -hd + 2, w - 4, mainD * 0.28);
      break;
    }

    case 'dining-table-6': {
      // Chairs tucked around
      ctx.shadowColor = 'transparent';
      const chairW = w * 0.22;
      const chairD = d * 0.22;
      ctx.fillStyle = secondary;
      for (let i = 0; i < 3; i++) {
        const cx = -hw + w * (0.2 + i * 0.3) - chairW / 2;
        roundedRect(ctx, cx, -hd - chairD * 0.45, chairW, chairD, 3);
        ctx.fill();
        ctx.stroke();
        roundedRect(ctx, cx, hd - chairD * 0.55, chairW, chairD, 3);
        ctx.fill();
        ctx.stroke();
      }
      // Tabletop
      roundedRect(ctx, -hw, -hd, w, d, 4);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'dining-table-round': {
      const r = Math.min(hw, hd);
      ctx.shadowColor = 'transparent';
      // 4 chairs
      ctx.fillStyle = secondary;
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        const cx = Math.cos(ang) * (r * 0.92);
        const cy = Math.sin(ang) * (r * 0.92);
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Round tabletop
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'rug': {
      ctx.shadowColor = 'transparent';
      roundedRect(ctx, -hw, -hd, w, d, 3);
      ctx.fillStyle = `${primary}bb`;
      ctx.fill();
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      // Inner border
      const inset = Math.min(w, d) * 0.1;
      ctx.strokeStyle = secondary;
      ctx.strokeRect(-hw + inset, -hd + inset, w - inset * 2, d - inset * 2);
      break;
    }

    case 'potted-plant':
    case 'garden-tree': {
      const r = Math.min(hw, hd);
      ctx.shadowColor = 'transparent';
      // Trunk/Pot
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.stroke();
      // Foliage leaves
      ctx.fillStyle = primary;
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * r * 0.38, Math.sin(ang) * r * 0.38, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = '#4f9a5f';
      ctx.fill();
      break;
    }

    case 'kitchen-counter-sink': {
      roundedRect(ctx, -hw, -hd, w, d, 2);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      // Sink basin
      const sw = w * 0.36;
      const sd = d * 0.65;
      roundedRect(ctx, -sw / 2, -sd / 2, sw, sd, 4);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();
      ctx.stroke();
      // Drain dot
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2, scale * 0.04), 0, Math.PI * 2);
      ctx.fillStyle = '#475569';
      ctx.fill();
      break;
    }

    case 'kitchen-stove': {
      roundedRect(ctx, -hw, -hd, w, d, 2);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      // Black glass cooktop
      roundedRect(ctx, -hw * 0.82, -hd * 0.78, w * 0.82, d * 0.78, 3);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      // 4 burners
      ctx.strokeStyle = '#94a3b8';
      const bx = w * 0.2;
      const by = d * 0.18;
      const br = Math.min(w, d) * 0.14;
      for (const sx of [-bx, bx]) {
        for (const sy of [-by, by]) {
          ctx.beginPath();
          ctx.arc(sx, sy, br, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      break;
    }

    case 'toilet': {
      // Tank
      roundedRect(ctx, -hw, -hd, w, d * 0.32, 3);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      // Oval bowl
      ctx.beginPath();
      ctx.ellipse(0, hd * 0.28, hw * 0.85, hd * 0.66, 0, 0, Math.PI * 2);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, hd * 0.3, hw * 0.55, hd * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'bathtub': {
      roundedRect(ctx, -hw, -hd, w, d, 8);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      // Inner basin
      const pad = Math.min(w, d) * 0.12;
      roundedRect(ctx, -hw + pad, -hd + pad, w - pad * 2, d - pad * 2, 10);
      ctx.fillStyle = '#e0f2fe';
      ctx.fill();
      ctx.stroke();
      // Drain
      ctx.beginPath();
      ctx.arc(-hw + pad * 2.2, 0, Math.max(2, scale * 0.04), 0, Math.PI * 2);
      ctx.fillStyle = '#64748b';
      ctx.fill();
      break;
    }

    case 'shower-cabin': {
      roundedRect(ctx, -hw, -hd, w, d, 3);
      ctx.fillStyle = '#e0f2fe';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      // Diagonal X drain lines
      ctx.strokeStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(-hw, -hd);
      ctx.lineTo(hw, hd);
      ctx.moveTo(hw, -hd);
      ctx.lineTo(-hw, hd);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(3, scale * 0.06), 0, Math.PI * 2);
      ctx.fillStyle = '#64748b';
      ctx.fill();
      break;
    }

    case 'bathroom-sink': {
      roundedRect(ctx, -hw, -hd, w, d, 3);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * 0.65, hd * 0.62, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#e0f2fe';
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'office-desk':
    case 'corner-desk': {
      if (item.type === 'corner-desk') {
        const arm = Math.min(w, d) * 0.45;
        ctx.beginPath();
        ctx.moveTo(-hw, -hd);
        ctx.lineTo(hw, -hd);
        ctx.lineTo(hw, hd);
        ctx.lineTo(hw - arm, hd);
        ctx.lineTo(hw - arm, -hd + arm);
        ctx.lineTo(-hw, -hd + arm);
        ctx.closePath();
        ctx.fillStyle = primary;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.stroke();
      } else {
        roundedRect(ctx, -hw, -hd, w, d, 3);
        ctx.fillStyle = primary;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.stroke();
      }
      // Monitor & keyboard
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-w * 0.22, -hd + d * 0.14, w * 0.44, d * 0.1);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-w * 0.16, -hd + d * 0.36, w * 0.32, d * 0.14);
      break;
    }

    case 'office-chair':
    case 'dining-chair': {
      const r = Math.min(hw, hd);
      roundedRect(ctx, -r * 0.85, -r * 0.85, r * 1.7, r * 1.7, 5);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      // Backrest bar
      roundedRect(ctx, -r * 0.85, -r * 0.85, r * 1.7, r * 0.32, 3);
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'tv-stand': {
      roundedRect(ctx, -hw, -hd, w, d, 3);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      // Slim TV bar
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-w * 0.38, -d * 0.1, w * 0.76, d * 0.2);
      break;
    }

    case 'floor-lamp': {
      const r = Math.min(hw, hd);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = secondary;
      ctx.fill();
      break;
    }

    case 'car-sedan':
    case 'car-suv':
    case 'car-pickup':
    case 'car-mpv': {
      // Realistic architectural 2D car top-down symbol with hood, windshield, cabin & wheels
      roundedRect(ctx, -hw, -hd, w, d, Math.min(w * 0.28, 12));
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      // Cabin roof + front/rear windshields
      roundedRect(ctx, -hw * 0.78, -hd * 0.45, w * 0.78, d * 0.56, 5);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.stroke();
      // Headlight markers at front (+hd)
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(-hw * 0.72, hd - 4, w * 0.22, 3);
      ctx.fillRect(hw * 0.5, hd - 4, w * 0.22, 3);
      break;
    }

    case 'stairs-straight':
    case 'stairs-l':
    case 'stairs-spiral': {
      roundedRect(ctx, -hw, -hd, w, d, 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      const steps = 10;
      ctx.beginPath();
      for (let i = 1; i < steps; i++) {
        const y = -hd + (i * d) / steps;
        ctx.moveTo(-hw, y);
        ctx.lineTo(hw, y);
      }
      ctx.stroke();
      // Direction arrow (UP)
      ctx.beginPath();
      ctx.moveTo(0, hd * 0.7);
      ctx.lineTo(0, -hd * 0.65);
      ctx.lineTo(-hw * 0.25, -hd * 0.35);
      ctx.moveTo(0, -hd * 0.65);
      ctx.lineTo(hw * 0.25, -hd * 0.35);
      ctx.stroke();
      break;
    }

    case 'koi-pond': {
      ctx.beginPath();
      ctx.ellipse(0, 0, hw, hd, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#64748b';
      ctx.stroke();
      break;
    }

    case 'ceiling-fan': {
      ctx.shadowColor = 'transparent';
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(hw, hd) * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * hw * 0.9, Math.sin(a) * hd * 0.9);
        ctx.stroke();
      }
      break;
    }

    case 'plant-monstera':
    case 'plant-calathea':
    case 'plant-fern':
    case 'palm-tree': {
      const r = Math.min(hw, hd);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = `${primary}bb`;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
        ctx.stroke();
      }
      break;
    }

    default: {
      // Cabinets, wardrobes, coffee table, fridge, washer, island, etc.
      roundedRect(ctx, -hw, -hd, w, d, 3);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();
      // Front edge indicator line
      ctx.beginPath();
      ctx.moveTo(-hw + 3, hd - 3);
      ctx.lineTo(hw - 3, hd - 3);
      ctx.strokeStyle = secondary;
      ctx.stroke();
      break;
    }
  }

  // Selection bounding highlight + rotate & resize handles
  if (isSelected) {
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#4f46e5';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(-hw - 4, -hd - 4, w + 8, d + 8);
    ctx.setLineDash([]);

    // Rotation stem + handle at top (-hd - 22)
    ctx.beginPath();
    ctx.moveTo(0, -hd - 4);
    ctx.lineTo(0, -hd - 20);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -hd - 22, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#4f46e5';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Resize handle at bottom-right (+hw + 4, +hd + 4)
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#4f46e5';
    ctx.lineWidth = 2;
    ctx.fillRect(hw - 1, hd - 1, 10, 10);
    ctx.strokeRect(hw - 1, hd - 1, 10, 10);
  }

  ctx.restore();
}
