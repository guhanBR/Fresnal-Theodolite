import { describe, it, expect } from 'vitest';
import { validateMissionSubmission } from '../src/services/missionValidator';

describe('Backend Mission Validator', () => {
  it('approves valid Level 1 optical completion and calculates stars & score', () => {
    const result = validateMissionSubmission(1, {
      alignmentErrorDeg: 0.4,
      nodesConnected: 2,
      completionTime: 40,
      mistakes: 0,
      calibrationAccuracy: 100,
      viaductStable: true
    });

    expect(result.status).toBe('COMPLETED');
    expect(result.stars).toBe(3);
    expect(result.score).toBeGreaterThan(900);
    expect(result.accuracy).toBeGreaterThanOrEqual(95);
  });

  it('rejects submission when viaduct is unstable or nodes missing', () => {
    const result = validateMissionSubmission(2, {
      alignmentErrorDeg: 1.0,
      nodesConnected: 1,
      completionTime: 50,
      mistakes: 0,
      calibrationAccuracy: 100,
      viaductStable: false
    });

    expect(result.status).toBe('FAILED');
    expect(result.stars).toBe(0);
  });

  it('rejects Level 2 submission if timer limit exceeded', () => {
    const result = validateMissionSubmission(2, {
      alignmentErrorDeg: 0.5,
      nodesConnected: 3,
      completionTime: 220,
      mistakes: 0,
      calibrationAccuracy: 100,
      viaductStable: true
    });

    expect(result.status).toBe('FAILED');
  });
});
