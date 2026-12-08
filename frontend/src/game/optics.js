export function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

export function radToDeg(rad) {
  return (rad * 180) / Math.PI;
}

export function normalizeAngle(deg) {
  let a = deg % 360;
  if (a < 0) a += 360;
  return a;
}

export function rayCircleIntersect(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;
  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) / 2;
  const t2 = (-b + sqrtD) / 2;
  if (t1 > 2) return t1;
  if (t2 > 2) return t2;
  return null;
}

export function rayRectIntersect(ox, oy, dx, dy, rect) {
  const tMinX = ((dx >= 0 ? rect.x : rect.x + rect.w) - ox) / (dx || 1e-9);
  const tMaxX = ((dx >= 0 ? rect.x + rect.w : rect.x) - ox) / (dx || 1e-9);
  const tMinY = ((dy >= 0 ? rect.y : rect.y + rect.h) - oy) / (dy || 1e-9);
  const tMaxY = ((dy >= 0 ? rect.y + rect.h : rect.y) - oy) / (dy || 1e-9);

  const tEnter = Math.max(tMinX, tMinY);
  const tExit = Math.min(tMaxX, tMaxY);
  if (tEnter <= tExit && tExit > 2 && tEnter > 2) {
    return tEnter;
  }
  return null;
}

/**
 * Vector Law of Reflection: r = d - 2 * (d . n) * n
 */
export function reflectVector(dx, dy, normalAngleDeg) {
  const rad = degToRad(normalAngleDeg);
  const nx = Math.cos(rad);
  const ny = Math.sin(rad);
  const dot = dx * nx + dy * ny;
  const rx = dx - 2 * dot * nx;
  const ry = dy - 2 * dot * ny;
  const len = Math.hypot(rx, ry) || 1;
  return { dx: rx / len, dy: ry / len };
}

/**
 * Traces the true optical laser path across prisms, obstacles, fog refraction bands, and target beacon.
 */
export function traceOpticalPath({
  origin,
  angleDeg,
  prisms = [],
  targetBeacon,
  obstacles = [],
  fogBands = [],
  bounds = { width: 960, height: 540 },
  maxBounces = 5
}) {
  let ox = origin.x;
  let oy = origin.y;
  let dx = Math.cos(degToRad(angleDeg));
  let dy = Math.sin(degToRad(angleDeg));

  const segments = [];
  const hitPrisms = new Set();
  let hitTarget = false;
  let lastBouncePrismId = null;

  for (let step = 0; step <= maxBounces; step++) {
    let closestT = 1600;
    let hitType = 'bounds';
    let hitObj = null;

    // 1. Check canvas bounds
    if (dx > 0) closestT = Math.min(closestT, (bounds.width - ox) / dx);
    if (dx < 0) closestT = Math.min(closestT, -ox / dx);
    if (dy > 0) closestT = Math.min(closestT, (bounds.height - oy) / dy);
    if (dy < 0) closestT = Math.min(closestT, -oy / dy);

    // 2. Check obstacles (cliffs / lighthouse walls)
    for (const obs of obstacles) {
      const t = rayRectIntersect(ox, oy, dx, dy, obs);
      if (t !== null && t < closestT) {
        closestT = t;
        hitType = 'obstacle';
        hitObj = obs;
      }
    }

    // 3. Check destination beacon
    if (targetBeacon) {
      const t = rayCircleIntersect(ox, oy, dx, dy, targetBeacon.x, targetBeacon.y, targetBeacon.r || 20);
      if (t !== null && t < closestT) {
        closestT = t;
        hitType = 'target';
        hitObj = targetBeacon;
      }
    }

    // 4. Check prisms
    for (const prism of prisms) {
      if (prism.id === lastBouncePrismId) continue;
      const t = rayCircleIntersect(ox, oy, dx, dy, prism.x, prism.y, prism.r || 22);
      if (t !== null && t < closestT) {
        closestT = t;
        hitType = 'prism';
        hitObj = prism;
      }
    }

    const ex = ox + dx * closestT;
    const ey = oy + dy * closestT;

    // Check if segment passes through any fog band (visual obscurity vs physical refraction)
    let obscured = false;
    let refracted = false;
    let refractionDelta = 0;

    for (const fog of fogBands) {
      const midX = (ox + ex) / 2;
      const midY = (oy + ey) / 2;
      if (midX >= fog.x && midX <= fog.x + fog.w && midY >= fog.y && midY <= fog.y + fog.h) {
        obscured = true;
        if (fog.refractionDeg && Math.abs(fog.refractionDeg) > 0) {
          refracted = true;
          refractionDelta += fog.refractionDeg;
        }
      }
    }

    segments.push({
      x1: ox,
      y1: oy,
      x2: ex,
      y2: ey,
      obscured,
      refracted,
      refractionDelta
    });

    if (hitType === 'target') {
      hitTarget = true;
      break;
    }

    if (hitType === 'prism' && hitObj) {
      hitPrisms.add(hitObj.id);
      lastBouncePrismId = hitObj.id;
      const reflected = reflectVector(dx, dy, hitObj.angleDeg);
      // Apply physical refraction deflection if inside a refraction band
      if (refractionDelta !== 0) {
        const refRad = Math.atan2(reflected.dy, reflected.dx) + degToRad(refractionDelta * 0.35);
        dx = Math.cos(refRad);
        dy = Math.sin(refRad);
      } else {
        dx = reflected.dx;
        dy = reflected.dy;
      }
      ox = hitObj.x;
      oy = hitObj.y;
    } else {
      break;
    }
  }

  // Compute angular error toward target (from last segment origin or direct)
  let alignmentErrorDeg = 0;
  if (!hitTarget && targetBeacon && segments.length > 0) {
    const last = segments[segments.length - 1];
    const beamAngle = radToDeg(Math.atan2(last.y2 - last.y1, last.x2 - last.x1));
    const idealAngle = radToDeg(Math.atan2(targetBeacon.y - last.y1, targetBeacon.x - last.x1));
    let diff = Math.abs(normalizeAngle(beamAngle) - normalizeAngle(idealAngle));
    if (diff > 180) diff = 360 - diff;
    alignmentErrorDeg = Number(diff.toFixed(2));
  } else if (hitTarget) {
    // Small residual error based on how close the beam center is to target center
    const last = segments[segments.length - 1];
    const idealAngle = radToDeg(Math.atan2(targetBeacon.y - last.y1, targetBeacon.x - last.x1));
    const beamAngle = radToDeg(Math.atan2(last.y2 - last.y1, last.x2 - last.x1));
    let diff = Math.abs(normalizeAngle(beamAngle) - normalizeAngle(idealAngle));
    if (diff > 180) diff = 360 - diff;
    alignmentErrorDeg = Number(diff.toFixed(2));
  }

  const requiredPrismsHit = hitPrisms.size >= prisms.length;
  const validConnection = hitTarget && requiredPrismsHit;

  return {
    segments,
    hitPrisms: Array.from(hitPrisms),
    nodesConnected: hitPrisms.size + (hitTarget ? 1 : 0),
    hitTarget,
    validConnection,
    alignmentErrorDeg
  };
}
