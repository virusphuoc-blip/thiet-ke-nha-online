import { describe, expect, it } from 'vitest';
import {
  distance,
  isWallDuplicate,
  pointInPolygon,
  polygonArea,
  projectPointOnSegment,
  snapPoint,
  totalFloorArea,
} from '../geometry';

describe('geometry utilities', () => {
  it('computes accurate Euclidean distance', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBeCloseTo(5);
  });

  it('computes polygon area in m² accurately', () => {
    const rect = [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 4 },
      { x: 0, y: 4 },
    ];
    expect(polygonArea(rect)).toBeCloseTo(20);
  });

  it('snaps coordinates to grid step', () => {
    expect(snapPoint({ x: 1.38, y: -2.14 }, 0.25)).toEqual({ x: 1.5, y: -2.25 });
  });

  it('detects point inside polygon', () => {
    const square = [
      { x: -2, y: -2 },
      { x: 2, y: -2 },
      { x: 2, y: 2 },
      { x: -2, y: 2 },
    ];
    expect(pointInPolygon({ x: 0, y: 0 }, square)).toBe(true);
    expect(pointInPolygon({ x: 3, y: 0 }, square)).toBe(false);
  });

  it('projects point onto wall segment', () => {
    const proj = projectPointOnSegment({ x: 2, y: 1 }, { x: 0, y: 0 }, { x: 4, y: 0 });
    expect(proj.t).toBeCloseTo(0.5);
    expect(proj.dist).toBeCloseTo(1);
  });

  it('detects duplicate walls in either direction', () => {
    const walls = [
      {
        id: 'w1',
        start: { x: 0, y: 0 },
        end: { x: 4, y: 0 },
        thickness: 0.16,
        height: 2.8,
        color: '#fff',
      },
    ];
    expect(isWallDuplicate({ x: 4, y: 0 }, { x: 0, y: 0 }, walls)).toBe(true);
    expect(isWallDuplicate({ x: 0, y: 0 }, { x: 0, y: 4 }, walls)).toBe(false);
  });

  it('sums total area across rooms', () => {
    const total = totalFloorArea([
      {
        id: 'r1',
        name: 'A',
        floorMaterial: 'wood-oak',
        points: [
          { x: 0, y: 0 },
          { x: 4, y: 0 },
          { x: 4, y: 3 },
          { x: 0, y: 3 },
        ],
      },
      {
        id: 'r2',
        name: 'B',
        floorMaterial: 'tile-white',
        points: [
          { x: 4, y: 0 },
          { x: 6, y: 0 },
          { x: 6, y: 3 },
          { x: 4, y: 3 },
        ],
      },
    ]);
    expect(total).toBeCloseTo(18);
  });
});
