/* ============================================================
   FRESNAL THEODOLITE - UI & Instrument Console Manager
   ============================================================ */
window.Fresnal = window.Fresnal || {};

window.Fresnal.UI = (function () {
  const M = window.Fresnal.Math;
  const T = window.Fresnal.Theodolite;
  const L = window.Fresnal.Levels;
  const Storage = window.Fresnal.Storage;
  const Sound = window.Fresnal.Sound;

  let toastTimer = null;

  function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach((el) => el.classList.remove('active'));
    const target = document.getElementById(`screen-${screenId}`);
    if (target) target.classList.add('active');
  }

  function showToast(msg, type = 'success') {
    const el = document.getElementById('feedback-toast');
    if (!el) return;
    el.textContent = msg;
    el.className = `feedback-toast ${type === 'error' ? 'error' : type === 'info' ? 'info' : ''}`;
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function updateMenuProgress() {
    const progress = Storage.loadProgress();
    const completedCount = Object.values(progress.levels).filter((l) => l.completed).length;
    const pct = Math.round((completedCount / 4) * 100);
    const textEl = document.getElementById('menu-progress-text');
    const fillEl = document.getElementById('menu-progress-fill');
    if (textEl) textEl.textContent = `${completedCount} / 4 Levels`;
    if (fillEl) fillEl.style.width = `${pct}%`;
  }

  function renderLevelSelection(onStartLevel) {
    const progress = Storage.loadProgress();
    const levels = L.getAllLevels();
    const grid = document.getElementById('levels-grid');
    if (!grid) return;

    const completedCount = Object.values(progress.levels).filter((l) => l.completed).length;
    const pct = Math.round((completedCount / 4) * 100);
    document.getElementById('levels-progress-pct').textContent = `${pct}%`;
    document.getElementById('levels-progress-fill').style.width = `${pct}%`;

    grid.innerHTML = '';
    levels.forEach((lvl) => {
      const p = progress.levels[lvl.id] || { completed: false, bestScore: 0, stars: 0 };
      const unlocked = lvl.id <= progress.unlockedLevel;
      const card = document.createElement('div');
      card.className = `level-card ${unlocked ? '' : 'locked'}`;

      const starsStr = '★'.repeat(p.stars) + '☆'.repeat(3 - p.stars);
      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-num">LEVEL ${lvl.id}</span>
          <span class="diff-badge ${lvl.diffClass}">${lvl.difficulty}</span>
        </div>
        <h3>${lvl.title}</h3>
        <p>${lvl.description}</p>
        <div class="level-meta">
          <div>
            <div class="level-stars">${starsStr}</div>
            <small style="color: var(--text-muted)">Best: ${p.bestScore} pts</small>
          </div>
          <button class="btn btn-sm ${unlocked ? 'btn-primary' : 'btn-secondary'}" ${unlocked ? '' : 'disabled'}>
            ${unlocked ? (p.completed ? 'Replay' : 'Play') : '🔒 Locked'}
          </button>
        </div>
      `;

      if (unlocked) {
        card.querySelector('button').addEventListener('click', () => {
          Sound.click();
          onStartLevel(lvl.id);
        });
      }
      grid.appendChild(card);
    });
  }

  function updateHUD(gameState) {
    const { level, inst, score, mistakes, elapsedSec } = gameState;
    document.getElementById('hud-level-badge').textContent = `LEVEL ${level.id}`;
    document.getElementById('hud-level-title').textContent = level.title;
    document.getElementById('hud-station').textContent = inst.stationId || 'NONE';
    document.getElementById('hud-score').textContent = score;
    document.getElementById('hud-mistakes').textContent = mistakes;
    document.getElementById('hud-timer').textContent = M.formatTime(elapsedSec);
    updateStepGuide(gameState);
  }

  function updateStepGuide(gameState) {
    const el = document.getElementById('step-guide-text');
    if (!el) return;
    const { level, inst, levelData, closest } = gameState;

    if (level.id === 1) {
      if (inst.stationId !== 'BM-A') {
        el.textContent = 'Step 1/7: Click the clear station BM-A in the center of the grass.';
      } else if (!inst.tripodPlaced) {
        el.textContent = 'Step 2/7: Drag the orange Tripod onto BM-A (or click "Place Tripod" on the right).';
      } else if (!inst.instrumentMounted) {
        el.textContent = 'Step 3/7: Click "Mount Theodolite" on the right panel.';
      } else if (!inst.legsAdjusted) {
        el.textContent = 'Step 4/7: Click "Adjust Legs" to stabilize the tripod.';
      } else if (!T.isPlumbAligned(inst)) {
        el.textContent = 'Step 5/7: Move the Plumb Bob X & Y sliders toward 0.00 to center over the nail.';
      } else if (!T.isLevelled(inst)) {
        el.textContent = 'Step 6/7: Click Foot Screws A, B, C (+ / −) until the green bubble enters the center ring.';
      } else if (!T.isFocused(inst, { focusDist: 65 })) {
        el.textContent = 'Step 7/7: Slide Eyepiece (~50) and Objective (~65) until Focus says "Sharp ✓".';
      } else {
        el.textContent = 'All set! Click the green "Complete Setup ✓" button on the right.';
      }
      return;
    }

    if (level.id === 2) {
      if (levelData.r1 === null) {
        if (closest && closest.aligned && closest.target.id === 'T1') {
          el.textContent = 'T1 aligned! Click "Record R₁ (T1)" on the right panel.';
        } else {
          el.textContent = 'Step 1/3: Use A/D or ◀/▶ (or drag the scene) to aim the crosshair at T1, then click Record R₁.';
        }
      } else if (levelData.r2 === null) {
        if (closest && closest.aligned && closest.target.id === 'T2') {
          el.textContent = 'T2 aligned! Click "Record R₂ (T2)" on the right panel.';
        } else {
          el.textContent = 'Step 2/3: Rotate clockwise past 0° to aim at T2, then click Record R₂.';
        }
      } else {
        el.textContent = 'Step 3/3: Calculate (R₂ − R₁ + 360) mod 360, enter it on the right, and click Submit!';
      }
      return;
    }

    if (level.id === 3) {
      if (levelData.vtAngle === null) {
        if (closest && closest.aligned && closest.target.id === 'TOWER-1') {
          el.textContent = 'TOWER-1 aligned! Click "Record Vertical Angle (α)" on the right.';
        } else {
          el.textContent = 'Step 1/2: Aim right to ~28° and tilt UP (W / ▲) to ~18.5° onto TOWER-1.';
        }
      } else {
        el.textContent = 'Step 2/2: Use the calculator (click "Use α") to compute ΔH = D×tan(α)+HI−HT, then Submit!';
      }
      return;
    }

    if (level.id === 4) {
      if (levelData.r1 === null || levelData.vt1 === null) {
        if (!T.isSetupComplete(inst)) {
          el.textContent = 'Phase 1 (STN-A): Click "Place & Mount", then center the bubble with Foot Screws.';
        } else if (levelData.r1 === null) {
          el.textContent = 'Phase 1: Aim at BM-1 (345°) and click "Lock BM-1 (R₁)".';
        } else {
          el.textContent = 'Phase 1: Aim at TP-1 (52.5°, +6.2°) and click "Lock TP-1 (R₂, α₁)".';
        }
      } else if (levelData.vt2 === null) {
        if (inst.stationId !== 'STN-B') {
          el.textContent = 'Phase 2: Click "Station B" on the right to move to STN-B.';
        } else if (!T.isSetupComplete(inst)) {
          el.textContent = 'Phase 2 (STN-B): Click "Place & Mount", then level the bubble.';
        } else {
          el.textContent = 'Phase 2: Aim at TOWER-N (118.4°, +21°) and click "Lock TOWER-N".';
        }
      } else {
        el.textContent = 'Final Step: Fill in the 3 Field Book calculations and click "Submit Survey Report"!';
      }
    }
  }

  function updateInstrumentReadouts(gameState, settings) {
    const { inst, closest } = gameState;
    const fmt = settings.angleFormat || 'dms';

    document.getElementById('readout-hz').textContent = M.formatAngle(inst.hzAngle, fmt, false);
    document.getElementById('readout-vt').textContent = M.formatAngle(inst.vtAngle, fmt, true);
    document.getElementById('readout-dir').textContent = M.compassLabel(inst.hzAngle);

    const setupPill = document.getElementById('inst-setup-pill');
    const setupOk = T.isSetupComplete(inst);
    setupPill.textContent = setupOk ? 'INSTRUMENT READY' : 'SETUP REQUIRED';
    setupPill.className = `status-pill ${setupOk ? 'ready' : ''}`;

    const alignEl = document.getElementById('readout-align');
    if (closest && closest.aligned) {
      alignEl.textContent = `LOCKED: ${closest.target.id}`;
      alignEl.className = 's-val ok';
    } else if (closest && closest.err < 6) {
      alignEl.textContent = `Near ${closest.target.id} (${closest.quality}%)`;
      alignEl.className = 's-val warn';
    } else {
      alignEl.textContent = 'No Target';
      alignEl.className = 's-val';
    }

    const bubbleEl = document.getElementById('readout-bubble');
    const levelled = T.isLevelled(inst);
    bubbleEl.textContent = levelled ? 'Levelled ✓' : 'Off-Center';
    bubbleEl.className = `s-val ${levelled ? 'ok' : 'bad'}`;

    const focusEl = document.getElementById('readout-focus');
    const focused = T.isFocused(inst, closest ? closest.target : null);
    focusEl.textContent = focused ? 'Sharp ✓' : 'Blurry';
    focusEl.className = `s-val ${focused ? 'ok' : 'warn'}`;

    // Update live bubble dot if present in task panel
    const dot = document.getElementById('live-bubble-dot');
    if (dot) {
      const b = T.getBubblePosition(inst);
      dot.style.left = `${50 + b.x * 36}%`;
      dot.style.top = `${50 - b.y * 36}%`;
    }
  }

  function renderHistory(history) {
    const list = document.getElementById('history-list');
    const count = document.getElementById('history-count');
    if (!list || !count) return;
    count.textContent = `${history.length} ${history.length === 1 ? 'entry' : 'entries'}`;
    if (history.length === 0) {
      list.innerHTML = '<div class="history-empty">No measurements recorded yet.</div>';
      return;
    }
    list.innerHTML = history
      .slice()
      .reverse()
      .map(
        (h) => `
      <div class="history-item">
        <span><strong>${h.label}</strong></span>
        <span style="font-family:var(--font-mono); color:var(--cyan-lcd)">${h.value}</span>
      </div>`
      )
      .join('');
  }

  function renderTaskPanel(gameState, handlers) {
    const panel = document.getElementById('task-panel');
    if (!panel) return;
    const { level, inst, levelData } = gameState;

    if (level.id === 1) {
      renderLevel1Panel(panel, inst, handlers);
    } else if (level.id === 2) {
      renderLevel2Panel(panel, inst, levelData, handlers);
    } else if (level.id === 3) {
      renderLevel3Panel(panel, inst, levelData, handlers);
    } else if (level.id === 4) {
      renderLevel4Panel(panel, inst, levelData, handlers);
    }
  }

  function renderBubbleAndScrewsHTML(inst) {
    return `
      <div class="bubble-widget">
        <div class="bubble-circle">
          <div class="bubble-ring"></div>
          <div class="bubble-dot" id="live-bubble-dot"></div>
        </div>
        <div style="font-size:0.78rem; color:#cbd5e1;">
          <strong>Circular Bubble Level</strong><br/>
          Adjust foot screws A, B, C until bubble centers inside ring.
        </div>
      </div>
      <div class="screw-row">
        <div class="screw-box">
          Screw A (${inst.screwA})
          <div class="screw-btns">
            <button data-screw="A" data-delta="-1">−</button>
            <button data-screw="A" data-delta="1">+</button>
          </div>
        </div>
        <div class="screw-box">
          Screw B (${inst.screwB})
          <div class="screw-btns">
            <button data-screw="B" data-delta="-1">−</button>
            <button data-screw="B" data-delta="1">+</button>
          </div>
        </div>
        <div class="screw-box">
          Screw C (${inst.screwC})
          <div class="screw-btns">
            <button data-screw="C" data-delta="-1">−</button>
            <button data-screw="C" data-delta="1">+</button>
          </div>
        </div>
      </div>
    `;
  }

  function bindScrewButtons(panel, handlers) {
    panel.querySelectorAll('button[data-screw]').forEach((btn) => {
      btn.addEventListener('click', () => {
        handlers.onAdjustScrew(btn.dataset.screw, Number(btn.dataset.delta));
      });
    });
  }

  function renderLevel1Panel(panel, inst, handlers) {
    const checks = [
      { label: '1. Select valid station (BM-A)', done: inst.stationId === 'BM-A' },
      { label: '2. Place tripod on station', done: inst.tripodPlaced },
      { label: '3. Mount theodolite', done: inst.instrumentMounted },
      { label: '4. Adjust tripod legs', done: inst.legsAdjusted },
      { label: '5. Center plumb bob', done: T.isPlumbAligned(inst) },
      { label: '6. Level bubble (Foot Screws)', done: T.isLevelled(inst) },
      { label: '7. Focus optics', done: T.isFocused(inst, { focusDist: 65 }) }
    ];

    panel.innerHTML = `
      <h4>Level 1: Instrument Setup</h4>
      <div class="setup-checklist">
        ${checks.map((c) => `<div class="check-item ${c.done ? 'done' : ''}"><span>${c.label}</span><span>${c.done ? '✓' : '○'}</span></div>`).join('')}
      </div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">
        <button class="btn btn-xs btn-secondary" id="l1-place-tripod" ${!inst.stationId || inst.tripodPlaced ? 'disabled' : ''}>Place Tripod</button>
        <button class="btn btn-xs btn-secondary" id="l1-mount" ${!inst.tripodPlaced || inst.instrumentMounted ? 'disabled' : ''}>Mount Theodolite</button>
        <button class="btn btn-xs btn-secondary" id="l1-legs" ${!inst.instrumentMounted || inst.legsAdjusted ? 'disabled' : ''}>Adjust Legs</button>
      </div>
      ${renderBubbleAndScrewsHTML(inst)}
      <div class="input-group">
        <label>Plumb Bob Centering (Goal: 0.00, 0.00) — Now: (${inst.plumbX.toFixed(2)}, ${inst.plumbY.toFixed(2)})</label>
        <div style="display:flex; gap:6px;">
          <input type="range" id="l1-plumb-x" min="-1" max="1" step="0.05" value="${inst.plumbX}" />
          <input type="range" id="l1-plumb-y" min="-1" max="1" step="0.05" value="${inst.plumbY}" />
        </div>
      </div>
      <div class="input-group">
        <label>Eyepiece (${inst.eyepieceFocus}, Goal ~50) &amp; Objective (${inst.objectiveFocus}, Goal ~65)</label>
        <div style="display:flex; gap:6px;">
          <input type="range" id="l1-eye" min="0" max="100" value="${inst.eyepieceFocus}" />
          <input type="range" id="l1-obj" min="0" max="100" value="${inst.objectiveFocus}" />
        </div>
      </div>
      <button class="btn btn-green btn-sm" id="l1-complete">Complete Setup ✓</button>
    `;

    panel.querySelector('#l1-place-tripod')?.addEventListener('click', handlers.onPlaceTripod);
    panel.querySelector('#l1-mount')?.addEventListener('click', handlers.onMount);
    panel.querySelector('#l1-legs')?.addEventListener('click', handlers.onAdjustLegs);
    panel.querySelector('#l1-plumb-x')?.addEventListener('input', (e) => handlers.onPlumbChange(Number(e.target.value), inst.plumbY));
    panel.querySelector('#l1-plumb-y')?.addEventListener('input', (e) => handlers.onPlumbChange(inst.plumbX, Number(e.target.value)));
    panel.querySelector('#l1-eye')?.addEventListener('input', (e) => handlers.onFocusChange(Number(e.target.value), inst.objectiveFocus));
    panel.querySelector('#l1-obj')?.addEventListener('input', (e) => handlers.onFocusChange(inst.eyepieceFocus, Number(e.target.value)));
    panel.querySelector('#l1-complete')?.addEventListener('click', handlers.onCompleteLevel1);
    bindScrewButtons(panel, handlers);
  }

  function renderLevel2Panel(panel, inst, data, handlers) {
    const r1Str = data.r1 !== null ? `${data.r1.toFixed(2)}°` : 'Not Recorded';
    const r2Str = data.r2 !== null ? `${data.r2.toFixed(2)}°` : 'Not Recorded';

    panel.innerHTML = `
      <h4>Level 2: Horizontal Angle</h4>
      <p class="task-desc">Lock onto <strong>T1</strong> and record R₁, then rotate clockwise past 0° to <strong>T2</strong> and record R₂.</p>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
        <button class="btn btn-sm btn-secondary" id="l2-rec1">Record R₁ (T1)</button>
        <button class="btn btn-sm btn-secondary" id="l2-rec2">Record R₂ (T2)</button>
      </div>
      <div style="font-size:0.8rem; background:var(--bg-dark); padding:7px 9px; border-radius:6px;">
        <div>R₁: <strong style="color:var(--cyan-lcd)">${r1Str}</strong></div>
        <div>R₂: <strong style="color:var(--cyan-lcd)">${r2Str}</strong></div>
        <div style="color:var(--text-muted); margin-top:3px;">
          ${data.r1 !== null && data.r2 !== null
            ? `Compute: (${data.r2.toFixed(2)} − ${data.r1.toFixed(2)} + 360) mod 360`
            : 'Formula: (R₂ − R₁ + 360°) mod 360°'}
        </div>
      </div>
      <div class="input-group">
        <label>Calculated Horizontal Angle (degrees)</label>
        <input type="number" step="0.01" id="l2-answer" class="text-input" placeholder="e.g. 68.75" />
      </div>
      <button class="btn btn-primary btn-sm" id="l2-submit">Submit Angle (Enter)</button>
    `;

    panel.querySelector('#l2-rec1').addEventListener('click', () => handlers.onRecordReading('T1'));
    panel.querySelector('#l2-rec2').addEventListener('click', () => handlers.onRecordReading('T2'));
    panel.querySelector('#l2-submit').addEventListener('click', () => {
      const val = parseFloat(panel.querySelector('#l2-answer').value);
      handlers.onSubmitLevel2(val);
    });
  }

  function renderCalculatorHTML() {
    return `
      <div class="calc-box">
        <input type="text" id="sci-calc-input" class="calc-display" placeholder="e.g. 80*tan(18.5)+1.55-1.25" />
        <div class="calc-keys">
          <button type="button" data-k="7">7</button>
          <button type="button" data-k="8">8</button>
          <button type="button" data-k="9">9</button>
          <button type="button" class="op" data-k="/">÷</button>
          <button type="button" data-k="4">4</button>
          <button type="button" data-k="5">5</button>
          <button type="button" data-k="6">6</button>
          <button type="button" class="op" data-k="*">×</button>
          <button type="button" data-k="1">1</button>
          <button type="button" data-k="2">2</button>
          <button type="button" data-k="3">3</button>
          <button type="button" class="op" data-k="-">−</button>
          <button type="button" data-k="0">0</button>
          <button type="button" data-k=".">.</button>
          <button type="button" class="op" data-k="tan(">tan(</button>
          <button type="button" class="op" data-k="+">+</button>
          <button type="button" data-k="(">(</button>
          <button type="button" data-k=")">)</button>
          <button type="button" id="calc-clr">C</button>
          <button type="button" class="op" id="calc-eq">=</button>
        </div>
      </div>
    `;
  }

  function bindCalculator(panel) {
    const input = panel.querySelector('#sci-calc-input');
    if (!input) return;
    panel.querySelectorAll('.calc-keys button[data-k]').forEach((btn) => {
      btn.addEventListener('click', () => {
        input.value += btn.dataset.k;
      });
    });
    panel.querySelector('#calc-clr')?.addEventListener('click', () => {
      input.value = '';
    });
    panel.querySelector('#calc-eq')?.addEventListener('click', () => {
      const res = M.evalCalc(input.value);
      input.value = Number.isFinite(res) ? res.toFixed(3) : 'Error';
    });
  }

  function renderLevel3Panel(panel, inst, data, handlers) {
    const vtStr = data.vtAngle !== null ? `${data.vtAngle.toFixed(2)}°` : 'Not Recorded';
    panel.innerHTML = `
      <h4>Level 3: Vertical Angle &amp; Elevation</h4>
      <p class="task-desc">
        Target: <strong>TOWER-1</strong> | D = <strong>80.0 m</strong> | HI = <strong>1.55 m</strong> | HT = <strong>1.25 m</strong>
      </p>
      <button class="btn btn-sm btn-secondary" id="l3-rec-vt">Record Vertical Angle (α)</button>
      <div style="font-size:0.8rem; background:var(--bg-dark); padding:7px 9px; border-radius:6px;">
        Recorded α: <strong style="color:var(--cyan-lcd)">${vtStr}</strong>
        ${data.vtAngle !== null ? '<button type="button" class="btn btn-xs btn-secondary" id="l3-use-alpha" style="margin-left:8px;">Use α in Calc</button>' : ''}
        <br/>
        <span style="color:var(--text-muted)">ΔH = D × tan(α) + HI − HT</span>
      </div>
      <div class="input-group">
        <label>Horizontal Distance D (m) — Given: 80.0 m</label>
        <input type="number" step="0.1" id="l3-dist" class="text-input" value="${data.distInput ?? '80.0'}" />
      </div>
      ${renderCalculatorHTML()}
      <div class="input-group">
        <label>Calculated Elevation Difference ΔH (m)</label>
        <input type="number" step="0.01" id="l3-answer" class="text-input" placeholder="e.g. 27.07" />
        <small id="l3-live-feedback" style="color:var(--text-muted); font-size:0.75rem;">Enter ΔH to see real-time plausibility check.</small>
      </div>
      <button class="btn btn-primary btn-sm" id="l3-submit">Submit Elevation (Enter)</button>
    `;

    bindCalculator(panel);
    const distEl = panel.querySelector('#l3-dist');
    const ansEl = panel.querySelector('#l3-answer');
    const fbEl = panel.querySelector('#l3-live-feedback');

    distEl.addEventListener('input', () => {
      data.distInput = distEl.value;
    });

    ansEl.addEventListener('input', () => {
      const val = parseFloat(ansEl.value);
      if (!Number.isFinite(val)) {
        fbEl.textContent = 'Enter a numeric elevation difference in meters.';
        fbEl.style.color = 'var(--text-muted)';
      } else if (val <= 0) {
        fbEl.textContent = 'Check sign: TOWER-1 is above the horizon (+α), so ΔH should be positive.';
        fbEl.style.color = 'var(--warning)';
      } else {
        fbEl.textContent = `Ready to submit ΔH = ${val.toFixed(2)} m.`;
        fbEl.style.color = 'var(--cyan-lcd)';
      }
    });

    panel.querySelector('#l3-use-alpha')?.addEventListener('click', () => {
      const calcInput = panel.querySelector('#sci-calc-input');
      const dVal = parseFloat(distEl.value) || 80;
      if (calcInput && data.vtAngle !== null) {
        calcInput.value = `${dVal}*tan(${data.vtAngle.toFixed(2)})+1.55-1.25`;
      }
    });
    panel.querySelector('#l3-rec-vt').addEventListener('click', handlers.onRecordVerticalL3);
    panel.querySelector('#l3-submit').addEventListener('click', () => {
      const val = parseFloat(panel.querySelector('#l3-answer').value);
      handlers.onSubmitLevel3(val);
    });
  }

  function renderLevel4Panel(panel, inst, data, handlers) {
    const stReady = T.isSetupComplete(inst);
    panel.innerHTML = `
      <h4>Level 4: Field Book &amp; Survey Report</h4>
      <div style="display:flex; gap:6px;">
        <button class="btn btn-xs ${inst.stationId === 'STN-A' ? 'btn-primary' : 'btn-secondary'}" id="l4-stn-a">Station A</button>
        <button class="btn btn-xs ${inst.stationId === 'STN-B' ? 'btn-primary' : 'btn-secondary'}" id="l4-stn-b">Station B</button>
        <button class="btn btn-xs btn-green" id="l4-quick-setup" ${!inst.stationId || stReady ? 'disabled' : ''}>Place &amp; Mount</button>
      </div>
      ${!stReady && inst.tripodPlaced ? renderBubbleAndScrewsHTML(inst) : ''}
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px;">
        <button class="btn btn-xs btn-secondary" id="l4-rec-bm1">Lock BM-1 (R₁)</button>
        <button class="btn btn-xs btn-secondary" id="l4-rec-tp1">Lock TP-1 (R₂, α₁)</button>
        <button class="btn btn-xs btn-secondary" id="l4-rec-twr" style="grid-column:span 2">Lock TOWER-N at STN-B (α₂)</button>
      </div>
      <table class="fieldbook-table">
        <thead><tr><th>Obs</th><th>Measured</th><th>Your Calc</th></tr></thead>
        <tbody>
          <tr>
            <td>∠BM1-A-TP1</td>
            <td>${data.r1 !== null && data.r2 !== null ? `${data.r1.toFixed(1)}°→${data.r2.toFixed(1)}°` : '—'}</td>
            <td><input type="number" step="0.01" id="l4-hz" class="text-input" style="padding:3px 5px;font-size:0.76rem" value="${data.ansHz ?? ''}" placeholder="deg" /></td>
          </tr>
          <tr>
            <td>ΔH₁ (TP-1)</td>
            <td>${data.vt1 !== null ? `α=${data.vt1.toFixed(1)}°, D=60` : '—'}</td>
            <td><input type="number" step="0.01" id="l4-dh1" class="text-input" style="padding:3px 5px;font-size:0.76rem" value="${data.ansDh1 ?? ''}" placeholder="m" /></td>
          </tr>
          <tr>
            <td>ΔH₂ (TWR)</td>
            <td>${data.vt2 !== null ? `α=${data.vt2.toFixed(1)}°, D=90` : '—'}</td>
            <td><input type="number" step="0.01" id="l4-dh2" class="text-input" style="padding:3px 5px;font-size:0.76rem" value="${data.ansDh2 ?? ''}" placeholder="m" /></td>
          </tr>
        </tbody>
      </table>
      <div style="font-size:0.72rem; color:var(--text-muted)">
        TP-1: HI=HT=1.5m | TOWER-N: HI=1.6m, HT=1.4m
      </div>
      <button class="btn btn-primary btn-sm" id="l4-submit">Submit Survey Report (Enter)</button>
    `;

    panel.querySelector('#l4-stn-a').addEventListener('click', () => handlers.onSelectStation('STN-A'));
    panel.querySelector('#l4-stn-b').addEventListener('click', () => handlers.onSelectStation('STN-B'));
    panel.querySelector('#l4-quick-setup').addEventListener('click', handlers.onQuickSetupL4);
    panel.querySelector('#l4-rec-bm1').addEventListener('click', () => handlers.onRecordL4('BM-1'));
    panel.querySelector('#l4-rec-tp1').addEventListener('click', () => handlers.onRecordL4('TP-1'));
    panel.querySelector('#l4-rec-twr').addEventListener('click', () => handlers.onRecordL4('TOWER-N'));

    panel.querySelector('#l4-hz').addEventListener('input', (e) => (data.ansHz = e.target.value));
    panel.querySelector('#l4-dh1').addEventListener('input', (e) => (data.ansDh1 = e.target.value));
    panel.querySelector('#l4-dh2').addEventListener('input', (e) => (data.ansDh2 = e.target.value));

    panel.querySelector('#l4-submit').addEventListener('click', () => {
      handlers.onSubmitLevel4(
        parseFloat(panel.querySelector('#l4-hz').value),
        parseFloat(panel.querySelector('#l4-dh1').value),
        parseFloat(panel.querySelector('#l4-dh2').value)
      );
    });
    bindScrewButtons(panel, handlers);
  }

  function showCompleteModal(summary, hasNextLevel) {
    document.getElementById('complete-title').textContent = `Level ${summary.levelId} Completed!`;
    document.getElementById('complete-stars').textContent = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
    document.getElementById('sum-score').textContent = summary.score;
    document.getElementById('sum-accuracy').textContent = `${summary.accuracy}%`;
    document.getElementById('sum-time').textContent = M.formatTime(summary.elapsedSec);
    document.getElementById('sum-counts').textContent = `${summary.correct} / ${summary.mistakes}`;
    document.getElementById('complete-feedback').textContent = summary.feedback;

    const nextBtn = document.getElementById('btn-next-level');
    nextBtn.style.display = hasNextLevel ? 'inline-flex' : 'none';
    document.getElementById('modal-complete').classList.remove('hidden');
  }

  return {
    showScreen,
    showToast,
    updateMenuProgress,
    renderLevelSelection,
    updateHUD,
    updateInstrumentReadouts,
    renderHistory,
    renderTaskPanel,
    showCompleteModal
  };
})();
