import { degToRad } from './optics';

export function renderOpticalScene(ctx, width, height, state) {
  const {
    levelConfig,
    hzAngle,
    vtAngle,
    prisms,
    fogBands,
    spotlightAngle,
    traceResult,
    isLocked,
    selectedPrismId,
    timeSec,
    focused
  } = state;

  ctx.clearRect(0, 0, width, height);

  // 1. Maritime Night Sky & Ocean
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#030b17');
  skyGrad.addColorStop(0.55, '#071d36');
  skyGrad.addColorStop(1, '#041224');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle stars
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  for (let i = 0; i < 28; i++) {
    const sx = (i * 137) % width;
    const sy = (i * 59) % (height * 0.45);
    ctx.fillRect(sx, sy, 1.5, 1.5);
  }

  // Ocean waves at bottom
  const oceanY = height - 68;
  ctx.fillStyle = '#062642';
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width; x += 24) {
    const y = oceanY + Math.sin(x * 0.025 + timeSec * 1.8) * 6;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Left & Right coastal cliffs
  ctx.fillStyle = '#0e1f33';
  ctx.fillRect(0, levelConfig.origin.y + 18, 165, height - levelConfig.origin.y);
  ctx.fillRect(width - 170, levelConfig.targetBeacon.y + 18, 170, height - levelConfig.targetBeacon.y);

  // 2. Rotating Lighthouse Spotlight Cone
  if (levelConfig.spotlight) {
    const sp = levelConfig.spotlight;
    ctx.save();
    ctx.translate(sp.x, sp.y);
    const startRad = degToRad(spotlightAngle - sp.coneHalfAngleDeg);
    const endRad = degToRad(spotlightAngle + sp.coneHalfAngleDeg);
    const coneGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 920);
    coneGrad.addColorStop(0, 'rgba(251, 191, 36, 0.36)');
    coneGrad.addColorStop(1, 'rgba(251, 191, 36, 0.0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 920, startRad, endRad);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Lighthouse tower on left cliff
  drawLighthouse(ctx, 68, levelConfig.origin.y + 18, timeSec);

  // 3. Obstacles (Sea Stacks / Spires)
  for (const obs of levelConfig.obstacles || []) {
    ctx.save();
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 11px Segoe UI, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText(obs.label || 'Rock', obs.x + obs.w / 2, obs.y + obs.h / 2);
    ctx.restore();
  }

  // 4. Sea-Fog & Refraction Bands
  for (const fog of fogBands || []) {
    ctx.save();
    const isRefract = fog.refractionDeg && Math.abs(fog.refractionDeg) > 0;
    ctx.fillStyle = isRefract ? 'rgba(245, 158, 11, 0.14)' : 'rgba(148, 163, 184, 0.16)';
    ctx.strokeStyle = isRefract ? 'rgba(251, 191, 36, 0.55)' : 'rgba(203, 213, 225, 0.35)';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(fog.x, fog.y, fog.w, fog.h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '700 10px Segoe UI, sans-serif';
    ctx.fillStyle = isRefract ? '#fcd34d' : '#cbd5e1';
    ctx.textAlign = 'center';
    ctx.fillText(fog.label, fog.x + fog.w / 2, fog.y + 16);
    ctx.restore();
  }

  // 5. Optical Laser / Ghost Beam Path
  if (traceResult && traceResult.segments) {
    for (const seg of traceResult.segments) {
      ctx.save();
      if (!isLocked) {
        // Ghost Beam Prediction
        ctx.strokeStyle = traceResult.validConnection
          ? 'rgba(56, 189, 248, 0.55)'
          : 'rgba(248, 250, 252, 0.35)';
        ctx.lineWidth = seg.obscured ? 1.5 : 2.2;
        ctx.setLineDash([8, 6]);
      } else {
        // Active Laser Viaduct
        ctx.strokeStyle = traceResult.validConnection ? '#22d3ee' : '#ef4444';
        ctx.lineWidth = seg.obscured ? 2.5 : 4;
        ctx.shadowColor = traceResult.validConnection ? '#22d3ee' : '#ef4444';
        ctx.shadowBlur = seg.obscured ? 4 : 14;
      }

      if (seg.obscured) {
        ctx.globalAlpha = 0.55;
      }

      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();

      // Refracted beam badge
      if (seg.refracted) {
        const mx = (seg.x1 + seg.x2) / 2;
        const my = (seg.y1 + seg.y2) / 2;
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`REFRACTED +${seg.refractionDelta}°`, mx, my - 10);
      }

      // Animated energy pulse on valid viaduct
      if (isLocked && traceResult.validConnection) {
        const t = (timeSec * 0.9) % 1;
        const px = seg.x1 + (seg.x2 - seg.x1) * t;
        const py = seg.y1 + (seg.y2 - seg.y1) * t;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 6. Prisms
  for (const prism of prisms) {
    const isHit = traceResult?.hitPrisms?.includes(prism.id);
    const isSelected = selectedPrismId === prism.id;
    drawPrismNode(ctx, prism, isHit, isSelected);
  }

  // 7. Destination Beacon
  drawDestinationBeacon(ctx, levelConfig.targetBeacon, traceResult?.hitTarget, timeSec, focused);

  // 8. Theodolite Instrument
  drawTheodoliteInstrument(ctx, levelConfig.origin, hzAngle, vtAngle, isLocked);
}

function drawLighthouse(ctx, x, baseY, timeSec) {
  ctx.save();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(x - 16, baseY);
  ctx.lineTo(x - 10, baseY - 125);
  ctx.lineTo(x + 10, baseY - 125);
  ctx.lineTo(x + 16, baseY);
  ctx.closePath();
  ctx.fill();

  // Red stripe
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(x - 13, baseY - 78, 26, 22);

  // Lantern room
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x - 12, baseY - 144, 24, 19);
  const pulse = 0.65 + Math.sin(timeSec * 4) * 0.35;
  ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
  ctx.beginPath();
  ctx.arc(x, baseY - 135, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPrismNode(ctx, prism, isHit, isSelected) {
  ctx.save();
  ctx.translate(prism.x, prism.y);

  if (isSelected) {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, prism.r + 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Mirror normal orientation
  ctx.rotate(degToRad(prism.angleDeg));

  // Reflective prism housing
  ctx.fillStyle = isHit ? 'rgba(34, 211, 238, 0.3)' : 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = isHit ? '#22d3ee' : '#94a3b8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-8, -22, 16, 44, 4);
  ctx.fill();
  ctx.stroke();

  // Reflective front face indicator (normal points +X)
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(8, -18);
  ctx.lineTo(8, 18);
  ctx.stroke();

  ctx.restore();

  // Label
  ctx.font = '700 11px Segoe UI, sans-serif';
  ctx.fillStyle = isHit ? '#67e8f9' : '#e2e8f0';
  ctx.textAlign = 'center';
  ctx.fillText(`${prism.id} (${Math.round(prism.angleDeg)}°)`, prism.x, prism.y + prism.r + 16);
}

function drawDestinationBeacon(ctx, target, isHit, timeSec, focused) {
  ctx.save();
  const r = target.r || 22;
  ctx.beginPath();
  ctx.arc(target.x, target.y, r + Math.sin(timeSec * 4) * 2, 0, Math.PI * 2);
  ctx.fillStyle = isHit ? 'rgba(34, 197, 94, 0.3)' : 'rgba(251, 191, 36, 0.18)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = isHit ? '#22c55e' : '#fbbf24';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(target.x, target.y, 7, 0, Math.PI * 2);
  ctx.fillStyle = isHit ? '#4ade80' : '#fbbf24';
  ctx.fill();

  ctx.font = '700 11px Segoe UI, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(focused ? target.id : `${target.id} (Unfocused)`, target.x, target.y - r - 8);
  ctx.restore();
}

function drawTheodoliteInstrument(ctx, origin, hzAngle, vtAngle, isLocked) {
  ctx.save();
  ctx.translate(origin.x, origin.y);

  // Tripod legs
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.lineTo(-16, 26);
  ctx.moveTo(0, 4);
  ctx.lineTo(16, 26);
  ctx.stroke();

  // Base
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-14, -6, 28, 12);

  // Rotating telescope tube
  ctx.rotate(degToRad(hzAngle));
  ctx.fillStyle = isLocked ? '#22d3ee' : '#e2e8f0';
  ctx.fillRect(-16, -6, 36, 12);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(16, -7, 6, 14);

  ctx.restore();
}
