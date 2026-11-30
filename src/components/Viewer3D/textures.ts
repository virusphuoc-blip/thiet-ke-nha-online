import * as THREE from 'three';
import type { FloorMaterialId } from '../../types/floorplan';

const textureCache = new Map<string, THREE.CanvasTexture>();

function createCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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
    const offset = (row % 2) * 256 + (row % 3) * 64;

    // Subtle plank tone variation
    const shade = ((row * 37) % 14) - 7;
    ctx.fillStyle = shade >= 0 ? `rgba(255,255,255,${shade / 220})` : `rgba(0,0,0,${-shade / 220})`;
    ctx.fillRect(0, y, 512, plankH);

    // Fine wood grain lines
    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 1.2;
    for (let g = 0; g < 10; g++) {
      const gy = y + (g + 0.5) * (plankH / 10);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= 512; x += 64) {
        ctx.lineTo(x, gy + Math.sin((x + row * 90) * 0.025 + g) * 2.2);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Plank horizontal seam
    ctx.strokeStyle = darkHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    // Vertical staggered joint
    const jointX = offset % 512;
    ctx.beginPath();
    ctx.moveTo(jointX, y);
    ctx.lineTo(jointX, y + plankH);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 0.72, 0.72);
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
      const tint = ((r * 7 + c * 13) % 9) - 4;
      ctx.fillStyle = tint >= 0 ? `rgba(255,255,255,${tint / 260})` : `rgba(0,0,0,${-tint / 260})`;
      ctx.fillRect(c * cell, r * cell, cell, cell);
    }
  }

  if (speckle) {
    for (let i = 0; i < 650; i++) {
      const sx = (i * 197) % 512;
      const sy = (i * 311) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)';
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 3;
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

  return finalizeTexture(canvas, 0.85, 0.85);
}

function generateMarbleTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512);
  ctx.fillStyle = '#eeece7';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic marble veins
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  for (let v = 0; v < 9; v++) {
    ctx.lineWidth = 1.2 + (v % 3) * 0.8;
    ctx.beginPath();
    let y = (v * 67) % 512;
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      y += Math.sin(x * 0.02 + v * 1.4) * 10;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Large 2x2 slab grout
  ctx.strokeStyle = 'rgba(180, 176, 168, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 0, 256, 256);
  ctx.strokeRect(0, 256, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);

  return finalizeTexture(canvas, 0.62, 0.62);
}

function generateCarpetTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  ctx.fillStyle = '#c8ccd2';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const dark = (x + y) % 8 === 0;
      ctx.fillStyle = dark ? 'rgba(71, 85, 105, 0.12)' : 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(x, y, 2, 2);
    }
  }
  return finalizeTexture(canvas, 1.4, 1.4);
}

function generateGrassTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(256);
  ctx.fillStyle = '#7aae63';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 256;
    const y = (i * 149) % 256;
    ctx.fillStyle = i % 3 === 0 ? '#689b52' : i % 3 === 1 ? '#8ec175' : '#5f8f4b';
    ctx.fillRect(x, y, 2, 5);
  }
  return finalizeTexture(canvas, 0.7, 0.7);
}

export function getFloorTexture(materialId: FloorMaterialId): THREE.CanvasTexture {
  const cached = textureCache.get(materialId);
  if (cached) return cached;

  let tex: THREE.CanvasTexture;
  switch (materialId) {
    case 'wood-oak':
      tex = generateWoodTexture('#d4b083', '#a67b4d', '#8c6239');
      break;
    case 'wood-walnut':
      tex = generateWoodTexture('#7b5438', '#563620', '#3f2615');
      break;
    case 'tile-white':
      tex = generateTileTexture('#f1f3f5', '#cfd6de', 4, false);
      break;
    case 'tile-concrete':
      tex = generateTileTexture('#b8bec6', '#8d96a0', 3, true);
      break;
    case 'tile-marble':
      tex = generateMarbleTexture();
      break;
    case 'carpet-grey':
      tex = generateCarpetTexture();
      break;
    case 'grass':
      tex = generateGrassTexture();
      break;
  }

  textureCache.set(materialId, tex);
  return tex;
}
