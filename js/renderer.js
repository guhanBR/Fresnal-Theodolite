/* ============================================================
   FRESNAL THEODOLITE - 2D Canvas Field & Optical Renderer
   ============================================================ */
window.Fresnal = window.Fresnal || {};

window.Fresnal.Renderer = (function () {
  const M = window.Fresnal.Math;
  const T = window.Fresnal.Theodolite;

  // Hitboxes returned each frame for mouse interaction
  let stationHitboxes = [];
  let tripodDragBox = null;
  let effectState = { type: null, startMs: 0 };

  function triggerEffect(type) {
    effectState = { type, startMs: performance.now() };
  }

  function render(ctx, width, height, state) {
    const { level, inst, targets, closest, dragTripod } = state;
    stationHitboxes = [];
    tripodDragBox = null;

    ctx.clearRect(0, 0, width, height);

    drawSkyAndHills(ctx, width, height, inst.hzAngle);
    drawFieldGround(ctx, width, height, level, inst);
    drawCompassTape(ctx, width, inst.hzAngle);

    // Draw panoramic targets based on horizontal & vertical angles
    if (targets && targets.length > 0) {
      for (const target of targets) {
        drawTargetInField(ctx, width, height, inst, target, closest && closest.target.id === target.id && closest.aligned);
      }
      if (inst.instrumentMounted) {
        drawMainFieldCrosshair(ctx, width, height, inst, closest);
        drawOffscreenTargetIndicators(ctx, width, height, inst, targets);
      }
    }

    // Draw survey stations on the ground
    drawStations(ctx, width, height, level, inst);

    // Draw the 2D Theodolite & Tripod at the active station
    if (inst.stationId) {
      const st = level.stations.find((s) => s.id === inst.stationId);
      if (st) {
        const sx = st.x * width;
        const sy = st.y * height;
        if (inst.tripodPlaced) {
          drawTripodAndTheodolite(ctx, sx, sy, inst, closest);
        }
      }
    }

    // Draggable tripod staging dock (when tripod not yet placed)
    if (!inst.tripodPlaced) {
      const dockX = dragTripod && dragTripod.active ? dragTripod.x : 86;
      const dockY = dragTripod && dragTripod.active ? dragTripod.y : height - 92;
      drawTripodDockIcon(ctx, dockX, dockY, dragTripod && dragTripod.active);
      tripodDragBox = { x: dockX - 42, y: dockY - 46, w: 84, h: 92 };
    }

    // Optical Reticle / Eyepiece Zoom Overlay
    if (inst.instrumentMounted && inst.reticleZoom) {
      drawEyepieceOverlay(ctx, width, height, inst, targets, closest);
    }

    // Success / Error Flash Animation
    if (effectState.type) {
      const elapsed = (performance.now() - effectState.startMs) / 450;
      if (elapsed >= 1) {
        effectState.type = null;
      } else {
        const alpha = (1 - elapsed) * 0.45;
        ctx.save();
        ctx.strokeStyle = effectState.type === 'success' ? `rgba(34, 197, 94, ${alpha})` : `rgba(239, 68, 68, ${alpha})`;
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, width - 10, height - 10);
        ctx.restore();
      }
    }
  }

  function drawSkyAndHills(ctx, w, h, hzAngle) {
    const horizonY = h * 0.44;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#0c2742');
    skyGrad.addColorStop(0.6, '#1e5b88');
    skyGrad.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY);

    // Parallax offset from horizontal rotation
    const pan = -((hzAngle % 360) / 360) * w * 1.4;

    // Clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    for (let i = -1; i <= 5; i++) {
      const cx = ((i * 260 + pan * 0.35) % (w + 300)) - 100;
      const cy = 62 + (i % 2) * 32;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 55, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 35, cy - 8, 38, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant hills
    ctx.fillStyle = '#1e4d3b';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = 0; x <= w; x += 24) {
      const worldX = x - pan * 0.6;
      const y = horizonY - 26 - Math.sin(worldX * 0.008) * 22 - Math.cos(worldX * 0.017) * 12;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, horizonY);
    ctx.closePath();
    ctx.fill();

    // Mid-ground buildings & trees
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 240 + 80 + pan * 0.85) % (w + 260)) - 80;
      if (i % 2 === 0) {
        // Survey shed / building
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(bx, horizonY - 34, 42, 34);
        ctx.fillStyle = '#0f2537';
        ctx.beginPath();
        ctx.moveTo(bx - 5, horizonY - 34);
        ctx.lineTo(bx + 21, horizonY - 50);
        ctx.lineTo(bx + 47, horizonY - 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(bx + 10, horizonY - 24, 10, 10);
      } else {
        // Pine / field tree
        ctx.fillStyle = '#5c4033';
        ctx.fillRect(bx + 12, horizonY - 18, 6, 18);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.moveTo(bx, horizonY - 14);
        ctx.lineTo(bx + 15, horizonY - 46);
        ctx.lineTo(bx + 30, horizonY - 14);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  function drawFieldGround(ctx, w, h, level, inst) {
    const horizonY = h * 0.44;
    const grassGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    grassGrad.addColorStop(0, '#1e6b45');
    grassGrad.addColorStop(0.5, '#175637');
    grassGrad.addColorStop(1, '#0f3d26');
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Perspective survey grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 6; i++) {
      const y = horizonY + Math.pow(i / 6, 1.5) * (h - horizonY);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Road strip
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 18);
    ctx.lineTo(w, horizonY + 34);
    ctx.lineTo(w, horizonY + 56);
    ctx.lineTo(0, horizonY + 36);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.setLineDash([14, 12]);
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 27);
    ctx.lineTo(w, horizonY + 45);
    ctx.stroke();
    ctx.setLineDash([]);

    // Level 1 environmental hazards for realism
    if (level.id === 1) {
      // Tree near STN-TREE
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(w * 0.22 - 28, h * 0.59, 28, 0, Math.PI * 2);
      ctx.arc(w * 0.22 + 20, h * 0.58, 22, 0, Math.PI * 2);
      ctx.fill();
      // Steep slope shading near STN-SLOPE
      ctx.fillStyle = 'rgba(120, 53, 15, 0.35)';
      ctx.beginPath();
      ctx.moveTo(w * 0.70, h * 0.65);
      ctx.lineTo(w * 0.90, h * 0.79);
      ctx.lineTo(w * 0.70, h * 0.82);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawCompassTape(ctx, w, hzAngle) {
    ctx.fillStyle = 'rgba(11, 27, 41, 0.78)';
    ctx.fillRect(0, 0, w, 34);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(w, 34);
    ctx.stroke();

    const pxPerDeg = 6;
    const center = w / 2;
    ctx.font = '600 11px Consolas, monospace';
    ctx.textAlign = 'center';

    const startDeg = Math.floor(hzAngle - center / pxPerDeg);
    const endDeg = Math.ceil(hzAngle + center / pxPerDeg);

    for (let d = startDeg; d <= endDeg; d++) {
      if (d % 5 !== 0) continue;
      const x = center + (d - hzAngle) * pxPerDeg;
      const norm = M.normalizeAngle(d);
      const major = norm % 15 === 0;
      ctx.strokeStyle = major ? '#cbd5e1' : 'rgba(148,163,184,0.4)';
      ctx.beginPath();
      ctx.moveTo(x, major ? 18 : 24);
      ctx.lineTo(x, 34);
      ctx.stroke();

      if (major) {
        const cardinals = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
        const label = cardinals[norm] || `${norm}°`;
        ctx.fillStyle = cardinals[norm] ? '#f97316' : '#e2e8f0';
        ctx.fillText(label, x, 14);
      }
    }

    // Center lubber needle
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(center - 5, 34);
    ctx.lineTo(center + 5, 34);
    ctx.lineTo(center, 27);
    ctx.closePath();
    ctx.fill();
  }

  function drawTargetInField(ctx, w, h, inst, target, isAligned) {
    const dHz = M.shortestSignedAngleDiff(target.hz, inst.hzAngle);
    if (Math.abs(dHz) > 58) return; // Outside field of view

    const horizonY = h * 0.44;
    const pxPerDeg = 6.5;
    const tx = w / 2 + dHz * pxPerDeg;
    const ty = horizonY + 8 - target.vt * 3.2;

    ctx.save();
    if (target.type === 'tower') {
      // Steel lattice tower from horizon up to ty
      const baseY = horizonY + 20;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx - 16, baseY);
      ctx.lineTo(tx - 4, ty);
      ctx.lineTo(tx + 4, ty);
      ctx.lineTo(tx + 16, baseY);
      ctx.stroke();
      // Cross braces
      for (let y = ty + 14; y < baseY; y += 16) {
        const frac = (y - ty) / (baseY - ty);
        const half = 4 + frac * 12;
        ctx.beginPath();
        ctx.moveTo(tx - half, y);
        ctx.lineTo(tx + half, y);
        ctx.stroke();
      }
      // Prism beacon at top
      ctx.fillStyle = isAligned ? '#22c55e' : '#f97316';
      ctx.beginPath();
      ctx.arc(tx, ty, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    } else if (target.type === 'rod') {
      // Red & white ranging rod
      const baseY = horizonY + 26;
      for (let seg = 0; seg < 4; seg++) {
        ctx.fillStyle = seg % 2 === 0 ? '#ef4444' : '#f8fafc';
        ctx.fillRect(tx - 3, ty + seg * 9, 6, 9);
      }
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(tx, ty, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Prism pole on mini tripod
      const baseY = horizonY + 26;
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tx, ty + 6);
      ctx.lineTo(tx - 10, baseY);
      ctx.moveTo(tx, ty + 6);
      ctx.lineTo(tx + 10, baseY);
      ctx.stroke();
      // Prism head
      ctx.fillStyle = isAligned ? '#22c55e' : '#38bdf8';
      ctx.fillRect(tx - 6, ty - 6, 12, 12);
      ctx.strokeStyle = '#ffffff';
      ctx.strokeRect(tx - 6, ty - 6, 12, 12);
    }

    // Target label pill
    ctx.font = '600 11px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isAligned ? '#22c55e' : 'rgba(15, 37, 55, 0.85)';
    ctx.fillRect(tx - 44, ty - 28, 88, 17);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(target.id, tx, ty - 16);

    if (isAligned) {
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, 15, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStations(ctx, w, h, level, inst) {
    for (const st of level.stations) {
      const sx = st.x * w;
      const sy = st.y * h;
      const selected = inst.stationId === st.id;

      stationHitboxes.push({ id: st.id, x: sx, y: sy, r: 28, station: st });

      // Station marker plate
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(sx, sy, 22, 10, 0, 0, Math.PI * 2);
      ctx.fillStyle = selected ? 'rgba(34, 197, 94, 0.35)' : 'rgba(249, 115, 22, 0.28)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = selected ? '#22c55e' : '#f97316';
      ctx.stroke();

      // Brass center nail
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();

      // Station label
      ctx.font = '700 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(st.id, sx, sy + 24);

      if (level.id === 1 && !inst.tripodPlaced) {
        ctx.font = '600 10px Segoe UI, sans-serif';
        ctx.fillStyle = st.valid ? '#86efac' : '#fca5a5';
        ctx.fillText(st.valid ? '✓ Clear & Flat (Click/Drop)' : '⚠ Poor Location', sx, sy + 38);
      }
      ctx.restore();
    }
  }

  function drawMainFieldCrosshair(ctx, w, h, inst, closest) {
    const horizonY = h * 0.44;
    const cx = w / 2;
    const cy = horizonY + 8 - inst.vtAngle * 3.2;
    const aligned = closest && closest.aligned;

    ctx.save();
    ctx.strokeStyle = aligned ? '#22c55e' : 'rgba(248, 250, 252, 0.75)';
    ctx.lineWidth = aligned ? 2 : 1.2;

    ctx.beginPath();
    ctx.arc(cx, cy, aligned ? 18 : 14, 0, Math.PI * 2);
    ctx.moveTo(cx - 24, cy);
    ctx.lineTo(cx - 6, cy);
    ctx.moveTo(cx + 6, cy);
    ctx.lineTo(cx + 24, cy);
    ctx.moveTo(cx, cy - 24);
    ctx.lineTo(cx, cy - 6);
    ctx.moveTo(cx, cy + 6);
    ctx.lineTo(cx, cy + 24);
    ctx.stroke();

    if (aligned) {
      ctx.font = '700 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#22c55e';
      ctx.fillText('READY — PRESS SPACE / LOCK', cx, cy + 32);
    }
    ctx.restore();
  }

  function drawOffscreenTargetIndicators(ctx, w, h, inst, targets) {
    const horizonY = h * 0.44;
    ctx.save();
    ctx.font = '700 11px Segoe UI, sans-serif';

    for (const t of targets) {
      const dHz = M.shortestSignedAngleDiff(t.hz, inst.hzAngle);
      if (Math.abs(dHz) > 35) {
        const goRight = dHz > 0;
        const x = goRight ? w - 18 : 18;
        const y = horizonY - 12;
        const label = goRight ? `${t.id} (${t.hz.toFixed(0)}°) ▶` : `◀ ${t.id} (${t.hz.toFixed(0)}°)`;
        const boxW = ctx.measureText(label).width + 16;

        ctx.fillStyle = 'rgba(249, 115, 22, 0.9)';
        ctx.beginPath();
        ctx.roundRect(goRight ? x - boxW : x, y - 13, boxW, 24, 6);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = goRight ? 'right' : 'left';
        ctx.fillText(label, goRight ? x - 8 : x + 8, y + 3);
      }
    }
    ctx.restore();
  }

  function drawTripodAndTheodolite(ctx, sx, sy, inst, closest) {
    ctx.save();
    const headY = sy - 92;
    const spread = inst.legsAdjusted ? 44 : 30;

    // Tripod legs
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 12, headY);
    ctx.lineTo(sx - spread, sy + 4);
    ctx.moveTo(sx + 12, headY);
    ctx.lineTo(sx + spread, sy + 4);
    ctx.moveTo(sx, headY + 4);
    ctx.lineTo(sx + 4, sy + 10);
    ctx.stroke();

    // Plumb bob string & weight
    const bobX = sx + inst.plumbX * 26;
    const bobY = sy - 14 + inst.plumbY * 6;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(sx, headY + 6);
    ctx.lineTo(bobX, bobY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = T.isPlumbAligned(inst) ? '#22c55e' : '#f97316';
    ctx.beginPath();
    ctx.moveTo(bobX - 5, bobY);
    ctx.lineTo(bobX + 5, bobY);
    ctx.lineTo(bobX, bobY + 12);
    ctx.closePath();
    ctx.fill();

    // Tripod head plate
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx - 24, headY - 6, 48, 10);

    if (inst.instrumentMounted) {
      // Tribrach + foot screws
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - 18, headY - 16, 36, 10);

      // Alidade standards (rotates visually slightly with hzAngle)
      const yawScale = Math.cos(M.degToRad(inst.hzAngle)) * 0.4 + 0.6;
      ctx.fillStyle = '#f97316';
      ctx.fillRect(sx - 15 * yawScale, headY - 54, 30 * yawScale, 38);

      // Digital display badge on instrument
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(sx - 11 * yawScale, headY - 34, 22 * yawScale, 12);

      // Tilting Telescope barrel
      ctx.save();
      ctx.translate(sx, headY - 46);
      ctx.rotate(M.degToRad(-inst.vtAngle * 0.7));
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-30, -8, 60, 16);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-35, -6, 8, 12); // Eyepiece
      ctx.fillStyle = closest && closest.aligned ? '#22c55e' : '#38bdf8';
      ctx.fillRect(28, -9, 6, 18); // Objective lens
      ctx.restore();
    }
    ctx.restore();
  }

  function drawTripodDockIcon(ctx, x, y, isDragging) {
    ctx.save();
    ctx.fillStyle = isDragging ? 'rgba(249, 115, 22, 0.25)' : 'rgba(15, 37, 55, 0.88)';
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 40, y - 44, 80, 88, 10);
    ctx.fill();
    ctx.stroke();

    // Mini tripod icon
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 22);
    ctx.lineTo(x - 22, y + 18);
    ctx.moveTo(x + 8, y - 22);
    ctx.lineTo(x + 22, y + 18);
    ctx.moveTo(x, y - 22);
    ctx.lineTo(x, y + 20);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(x - 14, y - 26, 28, 6);

    ctx.font = '700 10px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('DRAG TRIPOD', x, y + 36);
    ctx.restore();
  }

  function drawEyepieceOverlay(ctx, w, h, inst, targets, closest) {
    const cx = w - 108;
    const cy = 134;
    const r = 82;

    ctx.save();
    // Outer bezel
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = closest && closest.aligned ? '#22c55e' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Clip to circular lens
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#0c2742';
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Horizon inside reticle (shifts with vtAngle)
    const horizonOffset = inst.vtAngle * 4;
    ctx.fillStyle = '#1e6b45';
    ctx.fillRect(cx - r, cy + horizonOffset, r * 2, r * 2);

    // Apply focus blur if out of focus
    const blurPx = T.getFocusBlur(inst, closest ? closest.target : null);
    if (blurPx > 0.3 && typeof ctx.filter === 'string') {
      ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
    }

    // Draw zoomed targets in reticle
    if (targets) {
      for (const t of targets) {
        const dHz = M.shortestSignedAngleDiff(t.hz, inst.hzAngle);
        const dVt = t.vt - inst.vtAngle;
        if (Math.abs(dHz) < 12 && Math.abs(dVt) < 12) {
          const px = cx + dHz * 14;
          const py = cy - dVt * 14;
          ctx.fillStyle = closest && closest.target.id === t.id && closest.aligned ? '#22c55e' : '#f97316';
          ctx.beginPath();
          ctx.arc(px, py, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }

    ctx.filter = 'none';

    // Precision Crosshairs & Stadia lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    // Stadia ticks
    ctx.moveTo(cx - 12, cy - 22);
    ctx.lineTo(cx + 12, cy - 22);
    ctx.moveTo(cx - 12, cy + 22);
    ctx.lineTo(cx + 12, cy + 22);
    ctx.stroke();

    ctx.restore();

    // Label below eyepiece
    ctx.font = '600 10px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('EYEPIECE 8x', cx, cy + r + 18);
  }

  function getHitboxes() {
    return { stationHitboxes, tripodDragBox };
  }

  return {
    render,
    getHitboxes,
    triggerEffect
  };
})();
