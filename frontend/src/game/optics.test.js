import { describe, it, expect } from 'vitest';
import { traceOpticalPath, reflectVector } from './optics';
import { getLevelConfig } from './levels';

describe('2D Optical Physics Engine', () => {
  it('reflects vector according to Law of Reflection', () => {
    // Ray going right (+1, 0) hitting a mirror whose normal points (-1, 0) reflects back (-1, 0)
    const r = reflectVector(1, 0, 180);
    expect(r.dx).toBeCloseTo(-1, 4);
    expect(r.dy).toBeCloseTo(0, 4);
  });

  it('completes Level 1 laser viaduct when theodolite & prism are aligned', () => {
    const cfg = getLevelConfig(1);
    const alignedPrisms = cfg.prisms.map((p) => ({ ...p, angleDeg: 93.03 }));
    const res = traceOpticalPath({
      origin: cfg.origin,
      angleDeg: -18.2,
      prisms: alignedPrisms,
      targetBeacon: cfg.targetBeacon,
      obstacles: cfg.obstacles,
      fogBands: cfg.fogBands
    });

    expect(res.hitPrisms).toContain('P1');
    expect(res.hitTarget).toBe(true);
    expect(res.validConnection).toBe(true);
  });
});
