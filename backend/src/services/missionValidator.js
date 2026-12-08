const LEVEL_SPECS = {
  1: {
    requiredNodes: 2,
    maxErrorDeg: 2.8,
    maxTimeSec: 600,
    maxMistakes: 5,
    basePoints: 600,
    targetTimeSec: 90
  },
  2: {
    requiredNodes: 3,
    maxErrorDeg: 3.2,
    maxTimeSec: 185,
    maxMistakes: 6,
    basePoints: 900,
    targetTimeSec: 150
  }
};

/**
 * Authoritative backend validation of optical mission telemetry.
 * Never trusts frontend-supplied score or completion status.
 */
function validateMissionSubmission(levelNumber, telemetry = {}) {
  const spec = LEVEL_SPECS[levelNumber] || {
    requiredNodes: 2,
    maxErrorDeg: 3.0,
    maxTimeSec: 300,
    maxMistakes: 5,
    basePoints: 700,
    targetTimeSec: 120
  };

  const alignmentErrorDeg = Math.abs(Number(telemetry.alignmentErrorDeg ?? 99));
  const nodesConnected = Number(telemetry.nodesConnected ?? 0);
  const completionTime = Math.max(1, Math.round(Number(telemetry.completionTime ?? 999)));
  const mistakes = Math.max(0, Math.round(Number(telemetry.mistakes ?? 0)));
  const calibrationAccuracy = Math.max(0, Math.min(100, Number(telemetry.calibrationAccuracy ?? 100)));
  const viaductStable = Boolean(telemetry.viaductStable);

  const withinError = alignmentErrorDeg <= spec.maxErrorDeg;
  const allNodesConnected = nodesConnected >= spec.requiredNodes;
  const withinTime = completionTime <= spec.maxTimeSec;
  const withinMistakes = mistakes <= spec.maxMistakes;

  const passed = viaductStable && withinError && allNodesConnected && withinTime && withinMistakes;

  // Compute authoritative accuracy (0 - 100)
  const rawAcc = 100 - alignmentErrorDeg * 8 - mistakes * 3.5 - (100 - calibrationAccuracy) * 0.15;
  const accuracy = Number(Math.max(0, Math.min(100, rawAcc)).toFixed(2));

  if (!passed) {
    return {
      status: 'FAILED',
      score: Math.max(0, Math.round(nodesConnected * 60 - mistakes * 15)),
      accuracy,
      completionTime,
      mistakes,
      stars: 0,
      calibrationAccuracy
    };
  }

  const accuracyBonus = Math.round((accuracy / 100) * 350);
  const timeBonus = Math.max(0, Math.round((spec.targetTimeSec - completionTime) * 3));
  const calibrationBonus = calibrationAccuracy >= 90 ? 100 : 40;
  const noMistakeBonus = mistakes === 0 ? 150 : 0;

  const score = Math.max(100, spec.basePoints + accuracyBonus + timeBonus + calibrationBonus + noMistakeBonus);

  let stars = 1;
  if (accuracy >= 92 && mistakes === 0) stars = 3;
  else if (accuracy >= 78 && mistakes <= 2) stars = 2;

  return {
    status: 'COMPLETED',
    score,
    accuracy,
    completionTime,
    mistakes,
    stars,
    calibrationAccuracy
  };
}

module.exports = { validateMissionSubmission, LEVEL_SPECS };
