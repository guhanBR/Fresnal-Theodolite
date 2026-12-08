/* ============================================================
   FRESNAL THEODOLITE - Surveying Math & Calculations
   ============================================================ */
window.Fresnal = window.Fresnal || {};

window.Fresnal.Math = (function () {
  function degToRad(deg) {
    return (deg * Math.PI) / 180;
  }

  function radToDeg(rad) {
    return (rad * 180) / Math.PI;
  }

  function normalizeAngle(deg) {
    let a = deg % 360;
    if (a < 0) a += 360;
    return a;
  }

  function shortestSignedAngleDiff(targetDeg, currentDeg) {
    let diff = normalizeAngle(targetDeg) - normalizeAngle(currentDeg);
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return diff;
  }

  function horizontalAngle(firstReadingDeg, secondReadingDeg) {
    return normalizeAngle(secondReadingDeg - firstReadingDeg);
  }

  /**
   * Computes elevation difference ΔH from station ground to target point.
   * Formula: ΔH = D * tan(α) + HI - HT
   */
  function elevationDifference(distance, verticalAngleDeg, hi = 0, ht = 0) {
    return distance * Math.tan(degToRad(verticalAngleDeg)) + hi - ht;
  }

  function formatAngle(deg, format = 'dms', signed = false) {
    if (format === 'decimal') {
      if (signed) {
        const sign = deg >= 0 ? '+' : '-';
        return `${sign}${Math.abs(deg).toFixed(3)}°`;
      }
      return `${normalizeAngle(deg).toFixed(3)}°`;
    }

    const sign = signed ? (deg >= 0 ? '+' : '-') : '';
    const absDeg = signed ? Math.abs(deg) : normalizeAngle(deg);
    const totalSeconds = Math.round(absDeg * 3600);
    const d = Math.floor(totalSeconds / 3600) % 360;
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;

    const pad2 = (n) => String(n).padStart(2, '0');
    const pad3 = (n) => String(n).padStart(signed ? 2 : 3, '0');
    return `${sign}${pad3(d)}° ${pad2(m)}' ${pad2(s)}"`;
  }

  function compassLabel(deg) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const norm = normalizeAngle(deg);
    const idx = Math.round(norm / 45) % 8;
    return `${dirs[idx]} (${norm.toFixed(1)}°)`;
  }

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = Math.floor(totalSeconds % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  /**
   * Safe scientific calculator evaluator using degree trig functions.
   */
  function evalCalc(expr) {
    if (!expr || typeof expr !== 'string') return NaN;
    const sanitized = expr.replace(/[^0-9+\-*/().\s sincotagqrp]/gi, '');
    if (sanitized !== expr) return NaN;

    const sin = (x) => Math.sin(degToRad(x));
    const cos = (x) => Math.cos(degToRad(x));
    const tan = (x) => Math.tan(degToRad(x));
    const sqrt = (x) => Math.sqrt(x);
    const pi = Math.PI;

    try {
      const fn = new Function('sin', 'cos', 'tan', 'sqrt', 'pi', `return (${sanitized});`);
      const res = fn(sin, cos, tan, sqrt, pi);
      return typeof res === 'number' && Number.isFinite(res) ? res : NaN;
    } catch {
      return NaN;
    }
  }

  return {
    degToRad,
    radToDeg,
    normalizeAngle,
    shortestSignedAngleDiff,
    horizontalAngle,
    elevationDifference,
    formatAngle,
    compassLabel,
    formatTime,
    evalCalc
  };
})();
