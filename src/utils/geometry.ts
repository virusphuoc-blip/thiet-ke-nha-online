import type { Point2D, Room, Wall } from '../types/floorplan';

export function createId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function distance(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function wallLength(wall: Pick<Wall, 'start' | 'end'>): number {
  return distance(wall.start, wall.end);
}

export function wallAngle(wall: Pick<Wall, 'start' | 'end'>): number {
  return Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x);
}

export function snapValue(value: number, step: number): number {
  if (step <= 0) return value;
  return Math.round(value / step) * step;
}

export function snapPoint(point: Point2D, step: number): Point2D {
  return {
    x: Number(snapValue(point.x, step).toFixed(3)),
    y: Number(snapValue(point.y, step).toFixed(3)),
  };
}

/** Polygon area in m² using Shoelace formula */
export function polygonArea(points: Point2D[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % points.length];
    sum += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(sum) / 2;
}

/** Centroid of a polygon */
export function polygonCentroid(points: Point2D[]): Point2D {
  if (points.length === 0) return { x: 0, y: 0 };
  let cx = 0;
  let cy = 0;
  for (const p of points) {
    cx += p.x;
    cy += p.y;
  }
  return { x: cx / points.length, y: cy / points.length };
}

/** Ray-casting point-in-polygon test */
export function pointInPolygon(point: Point2D, polygon: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Project point onto line segment [a, b], returns distance and normalized t in [0, 1] */
export function projectPointOnSegment(
  p: Point2D,
  a: Point2D,
  b: Point2D,
): { point: Point2D; t: number; dist: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) {
    return { point: { ...a }, t: 0, dist: distance(p, a) };
  }
  const rawT = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  const t = Math.max(0, Math.min(1, rawT));
  const proj = { x: a.x + t * dx, y: a.y + t * dy };
  return { point: proj, t, dist: distance(p, proj) };
}

/** Total area of all rooms in m² */
export function totalFloorArea(rooms: Room[]): number {
  return rooms.reduce((acc, room) => acc + polygonArea(room.points), 0);
}

/** Bounding box of walls and rooms */
export function getPlanBounds(walls: Wall[], rooms: Room[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  centerX: number;
  centerY: number;
  width: number;
  height: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const w of walls) {
    minX = Math.min(minX, w.start.x, w.end.x);
    maxX = Math.max(maxX, w.start.x, w.end.x);
    minY = Math.min(minY, w.start.y, w.end.y);
    maxY = Math.max(maxY, w.start.y, w.end.y);
  }
  for (const r of rooms) {
    for (const p of r.points) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
  }

  if (!Number.isFinite(minX)) {
    return {
      minX: -5,
      maxX: 5,
      minY: -4,
      maxY: 4,
      centerX: 0,
      centerY: 0,
      width: 10,
      height: 8,
    };
  }

  return {
    minX,
    maxX,
    minY,
    maxY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

/** Check if two wall segments essentially overlap (to avoid duplicate overlapping walls when drawing adjacent rooms) */
export function isWallDuplicate(a: Point2D, b: Point2D, existing: Wall[], tol = 0.12): boolean {
  for (const w of existing) {
    const sameDir = distance(a, w.start) < tol && distance(b, w.end) < tol;
    const revDir = distance(a, w.end) < tol && distance(b, w.start) < tol;
    if (sameDir || revDir) return true;
  }
  return false;
}

export function formatMeters(m: number): string {
  return `${m.toFixed(2)} m`;
}

export function formatArea(area: number): string {
  return `${area.toFixed(1)} m²`;
}
