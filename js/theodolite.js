/* ============================================================
   FRESNAL THEODOLITE - Instrument Simulation & Physics
   ============================================================ */
window.Fresnal = window.Fresnal || {};

window.Fresnal.Theodolite = (function () {
  const M = window.Fresnal.Math;

  function createInstrument() {
    return {
      stationId: null,
      tripodPlaced: false,
      instrumentMounted: false,
      legsAdjusted: false,
      // 3-screw tribrach state (-10 to +10)
      screwA: 0,
      screwB: 0,
      screwC: 0,
      // Plumb bob centering offset (-1 to +1)
      plumbX: 0,
      plumbY: 0,
      // Focus (0 to 100)
      eyepieceFocus: 50,
      objectiveFocus: 50,
      // Telescope orientation
      hzAngle: 0,
      vtAngle: 0,
      // Modes
      fineMode: false,
      reticleZoom: true,
      lockedTargetId: null
    };
  }

  function getBubblePosition(inst) {
    // Tribrach 120-deg screw geometry:
    // A (top), B (bottom-left), C (bottom-right)
    const rawX = (inst.screwC - inst.screwB) * 0.0866;
    const rawY = (inst.screwA - 0.5 * (inst.screwB + inst.screwC)) * 0.1;
    const mag = Math.hypot(rawX, rawY);
    if (mag > 1) {
      return { x: rawX / mag, y: rawY / mag, mag: 1 };
    }
    return { x: rawX, y: rawY, mag };
  }

  function isLevelled(inst) {
    return getBubblePosition(inst).mag <= 0.14;
  }

  function isPlumbAligned(inst) {
    return Math.hypot(inst.plumbX, inst.plumbY) <= 0.16;
  }

  function isSetupComplete(inst) {
    return (
      Boolean(inst.stationId) &&
      inst.tripodPlaced &&
      inst.instrumentMounted &&
      inst.legsAdjusted &&
      isLevelled(inst) &&
      isPlumbAligned(inst)
    );
  }

  function getFocusBlur(inst, target) {
    const eyeErr = Math.abs(inst.eyepieceFocus - 50);
    const targetFocus = target && typeof target.focusDist === 'number' ? target.focusDist : 65;
    const objErr = Math.abs(inst.objectiveFocus - targetFocus);
    const totalErr = Math.max(0, eyeErr - 6) * 0.08 + Math.max(0, objErr - 8) * 0.08;
    return Math.min(8, totalErr);
  }

  function isFocused(inst, target) {
    return getFocusBlur(inst, target) <= 1.2;
  }

  function rotate(inst, dHz, dVt) {
    const scale = inst.fineMode ? 0.18 : 1.0;
    inst.hzAngle = M.normalizeAngle(inst.hzAngle + dHz * scale);
    inst.vtAngle = Math.max(-45, Math.min(45, inst.vtAngle + dVt * scale));
    inst.lockedTargetId = null;
  }

  function findClosestTarget(inst, targets) {
    if (!targets || targets.length === 0) return null;
    let best = null;
    let bestErr = Infinity;

    for (const t of targets) {
      const dHz = M.shortestSignedAngleDiff(t.hz, inst.hzAngle);
      const dVt = t.vt - inst.vtAngle;
      const err = Math.hypot(dHz, dVt);
      if (err < bestErr) {
        bestErr = err;
        best = {
          target: t,
          dHz,
          dVt,
          err,
          aligned: err <= 1.35,
          quality: Math.max(0, Math.min(100, Math.round(100 - err * 12)))
        };
      }
    }
    return best;
  }

  return {
    createInstrument,
    getBubblePosition,
    isLevelled,
    isPlumbAligned,
    isSetupComplete,
    getFocusBlur,
    isFocused,
    rotate,
    findClosestTarget
  };
})();
