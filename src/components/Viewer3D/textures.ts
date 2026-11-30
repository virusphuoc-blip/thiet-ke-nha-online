import * as THREE from 'three';
import type { FloorMaterialId, RoofType } from '../../types/floorplan';

const textureCache = new Map<string, THREE.CanvasTexture>();

function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function generateWoodTexture(baseHex: string, grainHex: string, darkHex: string): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const plankRows = 8;
  const plankH = 512 / plankRows;

  for (let row = 0; row < plankRows; row++) {
    const y = row * plankH;
    const offset = ((row * 173) % 410) + 40;

    // Natural wood tone variation per board
    const shade = ((row * 41) % 16) - 8;
    ctx.fillStyle = shade >= 0 ? `rgba(255,255,255,${shade / 240})` : `rgba(0,0,0,${-shade / 240})`;
    ctx.fillRect(0, y, 512, plankH);

    // Fine organic wood fibers
    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = 0.26;
    ctx.lineWidth = 1.1;
    for (let g = 0; g < 14; g++) {
      const gy = y + (g + 0.5) * (plankH / 14);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= 512; x += 32) {
        ctx.lineTo(x, gy + Math.sin((x + row * 85) * 0.02 + g * 0.7) * 2.1);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Subtle beveled plank seam
    ctx.strokeStyle = darkHex;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(offset % 512, y);
    ctx.lineTo(offset % 512, y + plankH);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 0.65, 0.65);
}

function generateTileTexture(
  baseHex: string,
  groutHex: string,
  gridCount = 4,
  speckle = false,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const cell = 512 / gridCount;
  for (let r = 0; r < gridCount; r++) {
    for (let c = 0; c < gridCount; c++) {
      const tint = ((r * 7 + c * 13) % 7) - 3;
      ctx.fillStyle = tint >= 0 ? `rgba(255,255,255,${tint / 280})` : `rgba(0,0,0,${-tint / 280})`;
      ctx.fillRect(c * cell, r * cell, cell, cell);
    }
  }

  if (speckle) {
    for (let i = 0; i < 1200; i++) {
      const sx = (i * 197 + 17) % 512;
      const sy = (i * 311 + 53) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)';
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 2.5;
  for (let i = 0; i <= gridCount; i++) {
    const pos = i * cell;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(512, pos);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 0.8, 0.8);
}

function generateMarbleTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512);
  ctx.fillStyle = '#f0ede8';
  ctx.fillRect(0, 0, 512, 512);

  // Soft cloudy depth patches
  for (let i = 0; i < 18; i++) {
    const x = (i * 137) % 512;
    const y = (i * 223) % 512;
    const grad = ctx.createRadialGradient(x, y, 8, x, y, 110);
    grad.addColorStop(0, 'rgba(180, 174, 165, 0.14)');
    grad.addColorStop(1, 'rgba(240, 237, 232, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Delicate organic Carrara marble veins
  for (let v = 0; v < 12; v++) {
    ctx.strokeStyle = v % 3 === 0 ? 'rgba(130, 138, 148, 0.22)' : 'rgba(165, 158, 148, 0.16)';
    ctx.lineWidth = 0.8 + (v % 3) * 0.7;
    ctx.beginPath();
    let y = (v * 53) % 512;
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 24) {
      y += Math.sin(x * 0.018 + v * 1.7) * 9 + Math.cos(x * 0.045 + v) * 3;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Subtle large-format 80x80cm slab grout
  ctx.strokeStyle = 'rgba(190, 185, 178, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 0, 256, 256);
  ctx.strokeRect(0, 256, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);

  return finalizeTexture(canvas, 0.58, 0.58);
}

function generateStonePaverTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512);
  ctx.fillStyle = '#9ea4ab';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 4;
  const cols = 4;
  const cw = 512 / cols;
  const ch = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const shift = (r % 2) * (cw / 2);
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + shift;
      const y = r * ch;
      const tone = 148 + ((r * 19 + c * 29 + 100) % 24) - 12;
      ctx.fillStyle = `rgb(${tone}, ${tone + 2}, ${tone + 4})`;
      ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
    }
  }

  // Granite mineral speckles
  for (let i = 0; i < 2200; i++) {
    const sx = (i * 157 + 13) % 512;
    const sy = (i * 263 + 41) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(30,41,59,0.12)';
    ctx.fillRect(sx, sy, 2, 2);
  }

  return finalizeTexture(canvas, 0.65, 0.65);
}

function generateCarpetTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  ctx.fillStyle = '#c5c9cf';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 3) {
    for (let x = 0; x < 256; x += 3) {
      const dark = (x + y) % 6 === 0;
      ctx.fillStyle = dark ? 'rgba(71, 85, 105, 0.12)' : 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(x, y, 2, 2);
    }
  }
  return finalizeTexture(canvas, 1.5, 1.5);
}

function generateGrassTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512);
  ctx.fillStyle = '#628a4d';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic lawn color patches (no cartoon bright neon green)
  for (let i = 0; i < 24; i++) {
    const x = (i * 149) % 512;
    const y = (i * 211) % 512;
    const g = ctx.createRadialGradient(x, y, 5, x, y, 85);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(116, 152, 86, 0.25)' : 'rgba(66, 98, 52, 0.22)');
    g.addColorStop(1, 'rgba(98, 138, 77, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }

  for (let i = 0; i < 3800; i++) {
    const x = (i * 73 + 11) % 512;
    const y = (i * 149 + 29) % 512;
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(74, 112, 56, 0.55)' : i % 3 === 1 ? 'rgba(128, 162, 96, 0.45)' : 'rgba(58, 88, 45, 0.45)';
    ctx.fillRect(x, y, 1.5, 5);
  }
  return finalizeTexture(canvas, 0.45, 0.45);
}

export function getFloorTexture(materialId: FloorMaterialId): THREE.CanvasTexture {
  const cached = textureCache.get(`floor:${materialId}`);
  if (cached) return cached;

  let tex: THREE.CanvasTexture;
  switch (materialId) {
    case 'wood-oak':
      tex = generateWoodTexture('#cfa677', '#9e7244', '#7f572f');
      break;
    case 'wood-walnut':
      tex = generateWoodTexture('#6d4a31', '#4a2e1b', '#351f10');
      break;
    case 'tile-white':
      tex = generateTileTexture('#f1f3f5', '#cfd6de', 4, false);
      break;
    case 'tile-concrete':
      tex = generateTileTexture('#b4bac2', '#89919b', 3, true);
      break;
    case 'tile-marble':
      tex = generateMarbleTexture();
      break;
    case 'carpet-grey':
      tex = generateCarpetTexture();
      break;
    case 'stone-paver':
      tex = generateStonePaverTexture();
      break;
    case 'grass':
      tex = generateGrassTexture();
      break;
  }

  textureCache.set(`floor:${materialId}`, tex);
  return tex;
}

/** Subtle architectural plaster/stucco bump map so painted walls look like real masonry */
export function getStuccoBumpTexture(): THREE.CanvasTexture {
  const key = 'stucco:bump';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4500; i++) {
    const x = (i * 97 + 13) % 256;
    const y = (i * 193 + 37) % 256;
    const v = 110 + ((i * 43) % 36);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = finalizeTexture(canvas, 2.5, 2.5, false);
  textureCache.set(key, tex);
  return tex;
}

/** Procedural PBR roof tile / corrugated sheet / concrete roof texture */
export function getRoofTexture(roofType: RoofType, baseHex: string): THREE.CanvasTexture {
  const key = `roof:${roofType}:${baseHex}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  if (roofType === 'thai' || roofType === 'japanese' || roofType === 'mansard') {
    // Overlapping ceramic/clay architectural roof tiles
    const rows = 10;
    const cols = 12;
    const rh = 512 / rows;
    const cw = 512 / cols;

    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      // Row shadow beneath overlapping tiles
      const grad = ctx.createLinearGradient(0, y, 0, y + rh);
      grad.addColorStop(0, 'rgba(0,0,0,0.28)');
      grad.addColorStop(0.25, 'rgba(255,255,255,0.08)');
      grad.addColorStop(0.85, 'rgba(0,0,0,0.06)');
      grad.addColorStop(1, 'rgba(0,0,0,0.24)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, 512, rh);

      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const tileShade = ((r * 11 + c * 17) % 9) - 4;
        ctx.fillStyle =
          tileShade >= 0
            ? `rgba(255,255,255,${tileShade / 180})`
            : `rgba(0,0,0,${-tileShade / 180})`;
        ctx.fillRect(x, y, cw, rh);

        // Vertical rib highlight/shadow
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rh);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + cw * 0.45, y);
        ctx.lineTo(x + cw * 0.45, y + rh);
        ctx.stroke();
      }
    }
  } else if (roofType === 'metal') {
    // Corrugated insulated steel roofing ribs
    for (let x = 0; x < 512; x += 24) {
      const grad = ctx.createLinearGradient(x, 0, x + 24, 0);
      grad.addColorStop(0, 'rgba(0,0,0,0.22)');
      grad.addColorStop(0.4, 'rgba(255,255,255,0.18)');
      grad.addColorStop(0.8, 'rgba(0,0,0,0.12)');
      grad.addColorStop(1, 'rgba(0,0,0,0.24)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 24, 512);
    }
  } else {
    // Clean matte waterproof architectural concrete deck with subtle joint lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      const p = i * 128;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
  }

  const tex = finalizeTexture(canvas, 3.2, 3.2);
  textureCache.set(key, tex);
  return tex;
}
