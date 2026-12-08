import { describe, it, expect } from 'vitest';
import { getLevelConfig, LEVEL_CONFIGS } from './levels';

describe('Level Configurations', () => {
  it('contains valid optical configs for Level 1 and Level 2', () => {
    expect(LEVEL_CONFIGS[1].prisms.length).toBe(1);
    expect(LEVEL_CONFIGS[2].prisms.length).toBe(2);
    expect(LEVEL_CONFIGS[2].fogBands.length).toBe(2);
    expect(LEVEL_CONFIGS[2].requiresCalibration).toBe(true);
  });

  it('falls back gracefully to Level 1 for unknown level numbers', () => {
    const fallback = getLevelConfig(99);
    expect(fallback.levelNumber).toBe(1);
  });
});
