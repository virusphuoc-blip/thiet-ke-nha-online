import * as THREE from 'three';
import {
  FLOOR_MATERIALS,
  FLOOR_TILE_SIZES,
  type FloorLayPattern,
  type FloorTileSize,
} from '../../constants/app';
import type { FloorMaterialId, RoofType } from '../../types/floorplan';

export interface PbrTextureSet {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
}

const loader = new THREE.TextureLoader();
const pbrSetCache = new Map<string, PbrTextureSet>();
const canvasTexCache = new Map<string, THREE.CanvasTexture>();

function loadTextureWithRepeat(
  url: string,
  rx: number,
  ry: number,
  isColor: boolean,
): THREE.Texture {
  const tex = loader.load(url);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 16;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

/**
 * Load a real photographic CC0 PBR texture set (Poly Haven) from /assets/textures/.
 * Diffuse + Normal + Roughness are all real photographed PBR maps.
 */
export function getPbrTextureSet(
  textureKey: string,
  repeatX = 1,
  repeatY = 1,
): PbrTextureSet {
  const rx = Number(repeatX.toFixed(2));
  const ry = Number(repeatY.toFixed(2));
  const cacheKey = `${textureKey}:${rx}x${ry}`;
  const cached = pbrSetCache.get(cacheKey);
  if (cached) return cached;

  const set: PbrTextureSet = {
    map: loadTextureWithRepeat(`/assets/textures/${textureKey}_diff.jpg`, rx, ry, true),
    normalMap: loadTextureWithRepeat(`/assets/textures/${textureKey}_nor.jpg`, rx, ry, false),
    roughnessMap: loadTextureWithRepeat(`/assets/textures/${textureKey}_rough.jpg`, rx, ry, false),
  };
  pbrSetCache.set(cacheKey, set);
  return set;
}

export function getFloorPbrSet(
  materialId: FloorMaterialId,
  tileSize: FloorTileSize = '60x60',
  layPattern: FloorLayPattern = 'straight',
): PbrTextureSet {
  const meta = FLOOR_MATERIALS.find((m) => m.id === materialId) ?? FLOOR_MATERIALS[0];
  let texKey = meta.textureKey;
  if (meta.group === 'wood' && layPattern === 'herringbone') {
    texKey = 'wood-herringbone';
  }
  const sizeMeta = FLOOR_TILE_SIZES.find((s) => s.id === tileSize) ?? FLOOR_TILE_SIZES[0];
  const baseRepeat = 0.55 * meta.tileScale * (meta.group === 'tile' ? sizeMeta.repeatFactor : 1);
  const rx = tileSize === '30x60' && meta.group === 'tile' ? baseRepeat * 1.35 : baseRepeat;
  const ry = layPattern === 'staggered' ? baseRepeat * 1.15 : baseRepeat;
  return getPbrTextureSet(texKey, rx, ry);
}

export function getFloorTexture(materialId: FloorMaterialId): THREE.Texture {
  return getFloorPbrSet(materialId).map;
}

export function getWallPlasterSet(repeatX = 0.35, repeatY = 0.35): PbrTextureSet {
  return getPbrTextureSet('wall-plaster', repeatX, repeatY);
}

export function getWallStoneSet(repeatX = 0.45, repeatY = 0.45): PbrTextureSet {
  return getPbrTextureSet('wall-stone', repeatX, repeatY);
}

export function getStuccoBumpTexture(): THREE.Texture {
  return getWallPlasterSet(0.35, 0.35).normalMap;
}

export function getRoofPbrSet(roofType: RoofType, repeatX = 3.5, repeatY = 2.5): PbrTextureSet {
  if (roofType === 'metal') {
    return getPbrTextureSet('roof-metal', repeatX, repeatY);
  }
  if (roofType === 'flat') {
    return getPbrTextureSet('tile-concrete', repeatX * 0.6, repeatY * 0.6);
  }
  return getPbrTextureSet('roof-tile', repeatX, repeatY);
}

export function getRoofTexture(roofType: RoofType): THREE.Texture {
  return getRoofPbrSet(roofType).map;
}

export function getFabricPbrSet(repeatX = 2.4, repeatY = 2.4): PbrTextureSet {
  return getPbrTextureSet('fabric', repeatX, repeatY);
}

export function getAsphaltPbrSet(repeatX = 6, repeatY = 2): PbrTextureSet {
  return getPbrTextureSet('asphalt', repeatX, repeatY);
}

export function getGrassPbrSet(repeatX = 6, repeatY = 6): PbrTextureSet {
  return getPbrTextureSet('grass', repeatX, repeatY);
}

export function getStonePaverPbrSet(repeatX = 4, repeatY = 4): PbrTextureSet {
  return getPbrTextureSet('stone-paver', repeatX, repeatY);
}

/** Realistic 4K-style architectural photograph texture for Smart TV screens */
export function getTvScreenTexture(): THREE.CanvasTexture {
  const key = 'tv-screen-4k';
  const cached = canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d')!;

  // Scenic mountain sunset wallpaper
  const sky = ctx.createLinearGradient(0, 0, 0, 200);
  sky.addColorStop(0, '#0f294a');
  sky.addColorStop(0.5, '#3b6ea5');
  sky.addColorStop(0.85, '#f29f6d');
  sky.addColorStop(1, '#fde68a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 288);

  // Sun reflection
  ctx.fillStyle = 'rgba(255,244,214,0.85)';
  ctx.beginPath();
  ctx.arc(360, 145, 26, 0, Math.PI * 2);
  ctx.fill();

  // Mountain silhouettes
  ctx.fillStyle = '#1d3557';
  ctx.beginPath();
  ctx.moveTo(0, 210);
  ctx.lineTo(95, 130);
  ctx.lineTo(185, 180);
  ctx.lineTo(295, 118);
  ctx.lineTo(410, 175);
  ctx.lineTo(512, 140);
  ctx.lineTo(512, 288);
  ctx.lineTo(0, 288);
  ctx.closePath();
  ctx.fill();

  // Lake foreground
  const lake = ctx.createLinearGradient(0, 200, 0, 288);
  lake.addColorStop(0, '#1e3a5f');
  lake.addColorStop(1, '#0b192c');
  ctx.fillStyle = lake;
  ctx.fillRect(0, 205, 512, 83);

  // Shimmering reflection on lake
  ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(336 + i * 2, 212 + i * 8, 48 - i * 4, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  canvasTexCache.set(key, tex);
  return tex;
}

/** Realistic framed architectural painting canvas */
export function getPaintingTexture(): THREE.CanvasTexture {
  const key = 'painting-art-01';
  const cached = canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 256, 192);
  bg.addColorStop(0, '#efe8dc');
  bg.addColorStop(1, '#d9cbb6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 192);

  // Abstract warm terracotta & sage minimalist architectural art
  ctx.fillStyle = '#b96d4b';
  ctx.beginPath();
  ctx.arc(165, 72, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#334e58';
  ctx.beginPath();
  ctx.moveTo(20, 170);
  ctx.quadraticCurveTo(95, 78, 175, 170);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(55, 155);
  ctx.bezierCurveTo(95, 95, 145, 120, 215, 65);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  canvasTexCache.set(key, tex);
  return tex;
}

/** Shimmering caustic water texture for swimming pool and koi pond */
export function getPoolWaterTexture(): THREE.CanvasTexture {
  const key = 'pool-water-caustics';
  const cached = canvasTexCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#22d3ee');
  grad.addColorStop(1, '#0284c7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const cx = (i * 53) % 256;
    const cy = (i * 89) % 256;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24 + (i % 14), 12 + (i % 9), (i * 0.5) % Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  canvasTexCache.set(key, tex);
  return tex;
}
