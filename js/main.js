/* ============================================================
   FRESNAL THEODOLITE - Main Game Engine & Input Controller
   ============================================================ */
(function () {
  const M = window.Fresnal.Math;
  const Sound = window.Fresnal.Sound;
  const Storage = window.Fresnal.Storage;
  const T = window.Fresnal.Theodolite;
  const L = window.Fresnal.Levels;
  const R = window.Fresnal.Renderer;
  const UI = window.Fresnal.UI;

  let settings = Storage.loadSettings();
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let lastTime = 0;

  const keysPressed = {};
  let activeDpadDir = null;
  let dragState = { mode: null, startX: 0, startY: 0, active: false, x: 0, y: 0 };

  let gameState = null;

  function init() {
    canvas = document.getElementById('sim-canvas');
    ctx = canvas.getContext('2d');

    applySettingsToAudio();
    bindNavigation();
    bindSettingsUI();
    bindGameplayControls();
    bindKeyboard();
    bindCanvasMouse();

    UI.updateMenuProgress();
    UI.showScreen('menu');
  }

  function applySettingsToAudio() {
    Sound.setEnabled(settings.soundEnabled);
    Sound.setVolume((settings.volume ?? 70) / 100);
  }

  function bindNavigation() {
    document.getElementById('btn-start-game').addEventListener('click', () => {
      Sound.click();
      const prog = Storage.loadProgress();
      startLevel(prog.unlockedLevel);
    });

    document.getElementById('btn-level-select').addEventListener('click', () => {
      Sound.click();
      UI.renderLevelSelection(startLevel);
      UI.showScreen('levels');
    });

    document.getElementById('btn-how-to-play').addEventListener('click', () => {
      Sound.click();
      UI.showScreen('howto');
    });

    document.getElementById('btn-howto-start').addEventListener('click', () => {
      Sound.click();
      startLevel(1);
    });

    document.getElementById('btn-instructions').addEventListener('click', () => {
      Sound.click();
      UI.showScreen('instructions');
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      Sound.click();
      syncSettingsUI();
      UI.showScreen('settings');
    });

    document.getElementById('btn-exit-restart').addEventListener('click', () => {
      Sound.click();
      UI.updateMenuProgress();
      UI.showScreen('menu');
    });

    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Sound.click();
        const target = btn.dataset.nav;
        if (target === 'levels') UI.renderLevelSelection(startLevel);
        if (target === 'menu') UI.updateMenuProgress();
        UI.showScreen(target);
      });
    });

    // Modals
    document.getElementById('btn-pause').addEventListener('click', togglePause);
    document.getElementById('btn-resume').addEventListener('click', togglePause);
    document.getElementById('btn-restart-level').addEventListener('click', () => {
      Sound.click();
      document.getElementById('modal-pause').classList.add('hidden');
      startLevel(gameState.level.id);
    });
    document.getElementById('btn-pause-instructions').addEventListener('click', () => {
      Sound.click();
      document.getElementById('modal-pause').classList.add('hidden');
      stopLoop();
      UI.showScreen('instructions');
    });
    document.getElementById('btn-pause-menu').addEventListener('click', () => {
      Sound.click();
      document.getElementById('modal-pause').classList.add('hidden');
      stopLoop();
      UI.updateMenuProgress();
      UI.showScreen('menu');
    });

    document.getElementById('btn-next-level').addEventListener('click', () => {
      Sound.click();
      document.getElementById('modal-complete').classList.add('hidden');
      startLevel(Math.min(4, gameState.level.id + 1));
    });
    document.getElementById('btn-replay-level').addEventListener('click', () => {
      Sound.click();
      document.getElementById('modal-complete').classList.add('hidden');
      startLevel(gameState.level.id);
    });
    document.getElementById('btn-complete-menu').addEventListener('click', () => {
      Sound.click();
      document.getElementById('modal-complete').classList.add('hidden');
      stopLoop();
      UI.updateMenuProgress();
      UI.showScreen('menu');
    });
  }

  function syncSettingsUI() {
    document.getElementById('setting-sound').checked = settings.soundEnabled;
    document.getElementById('setting-volume').value = settings.volume;
    document.getElementById('setting-volume-val').textContent = `${settings.volume}%`;
    document.getElementById('setting-angle-format').value = settings.angleFormat;
    document.getElementById('setting-hints').checked = settings.hintsEnabled;
  }

  function bindSettingsUI() {
    document.getElementById('setting-sound').addEventListener('change', (e) => {
      settings.soundEnabled = e.target.checked;
      Storage.saveSettings(settings);
      applySettingsToAudio();
      Sound.click();
    });

    document.getElementById('setting-volume').addEventListener('input', (e) => {
      settings.volume = Number(e.target.value);
      document.getElementById('setting-volume-val').textContent = `${settings.volume}%`;
      Storage.saveSettings(settings);
      applySettingsToAudio();
    });

    document.getElementById('setting-angle-format').addEventListener('change', (e) => {
      settings.angleFormat = e.target.value;
      Storage.saveSettings(settings);
      Sound.click();
    });

    document.getElementById('setting-hints').addEventListener('change', (e) => {
      settings.hintsEnabled = e.target.checked;
      Storage.saveSettings(settings);
      Sound.click();
    });

    document.getElementById('btn-reset-progress').addEventListener('click', () => {
      if (confirm('Reset all campaign scores, stars, and unlocked levels?')) {
        Storage.resetProgress();
        UI.updateMenuProgress();
        Sound.click();
        alert('Progress has been reset.');
      }
    });
  }

  function startLevel(levelId) {
    const level = L.getLevel(levelId);
    const inst = T.createInstrument();

    if (level.id === 1) {
      inst.screwA = 4;
      inst.screwB = -3;
      inst.screwC = 2;
      inst.plumbX = 0.45;
      inst.plumbY = -0.35;
      inst.eyepieceFocus = 25;
      inst.objectiveFocus = 35;
    } else if (level.id === 2 || level.id === 3) {
      inst.stationId = level.stations[0].id;
      inst.tripodPlaced = true;
      inst.instrumentMounted = true;
      inst.legsAdjusted = true;
      inst.hzAngle = level.id === 2 ? 310 : 10;
      inst.vtAngle = 0;
    } else if (level.id === 4) {
      inst.stationId = 'STN-A';
      inst.screwA = 2;
      inst.screwB = -2;
      inst.screwC = 1;
      inst.hzAngle = 330;
    }

    gameState = {
      level,
      inst,
      paused: false,
      completed: false,
      elapsedSec: 0,
      score: 0,
      correct: 0,
      mistakes: 0,
      hintIdx: 0,
      history: [],
      closest: null,
      levelData: {
        r1: null,
        r2: null,
        vtAngle: null,
        vt1: null,
        vt2: null,
        ansHz: '',
        ansDh1: '',
        ansDh2: ''
      }
    };

    document.getElementById('hint-banner').classList.add('hidden');
    document.getElementById('modal-pause').classList.add('hidden');
    document.getElementById('modal-complete').classList.add('hidden');

    UI.showScreen('game');
    UI.renderHistory(gameState.history);
    refreshTaskPanel();
    UI.updateHUD(gameState);

    if (settings.hintsEnabled && level.hints.length > 0) {
      showHint(0);
    }

    startLoop();
  }

  function getActiveTargets() {
    if (!gameState) return [];
    const { level, inst } = gameState;
    if (level.targetsByStation) {
      return level.targetsByStation[inst.stationId] || [];
    }
    return level.targets || [];
  }

  function refreshTaskPanel() {
    UI.renderTaskPanel(gameState, {
      onSelectStation: selectStation,
      onPlaceTripod: placeTripod,
      onMount: mountInstrument,
      onAdjustLegs: adjustLegs,
      onPlumbChange: (x, y) => {
        gameState.inst.plumbX = x;
        gameState.inst.plumbY = y;
        Sound.adjust();
        refreshTaskPanel();
      },
      onFocusChange: (eye, obj) => {
        gameState.inst.eyepieceFocus = eye;
        gameState.inst.objectiveFocus = obj;
        refreshTaskPanel();
      },
      onAdjustScrew: (screw, delta) => {
        const key = `screw${screw}`;
        gameState.inst[key] = Math.max(-10, Math.min(10, gameState.inst[key] + delta));
        Sound.adjust();
        refreshTaskPanel();
      },
      onCompleteLevel1: handleCompleteLevel1,
      onRecordReading: handleRecordLevel2,
      onSubmitLevel2: handleSubmitLevel2,
      onRecordVerticalL3: handleRecordLevel3,
      onSubmitLevel3: handleSubmitLevel3,
      onQuickSetupL4: handleQuickSetupL4,
      onRecordL4: handleRecordLevel4,
      onSubmitLevel4: handleSubmitLevel4
    });
  }

  function selectStation(stationId) {
    if (!gameState) return;
    const st = gameState.level.stations.find((s) => s.id === stationId);
    if (!st) return;

    if (!st.valid) {
      gameState.mistakes += 1;
      gameState.score = Math.max(0, gameState.score - 25);
      Sound.error();
      UI.showToast(st.reason || 'Invalid station!', 'error');
      return;
    }

    if (gameState.level.id === 4 && gameState.inst.stationId !== stationId) {
      // Relocate instrument to new station in Level 4
      gameState.inst.stationId = stationId;
      gameState.inst.tripodPlaced = false;
      gameState.inst.instrumentMounted = false;
      gameState.inst.legsAdjusted = false;
      gameState.inst.screwA = 2;
      gameState.inst.screwB = -2;
      gameState.inst.screwC = 1;
    } else {
      gameState.inst.stationId = stationId;
    }

    Sound.click();
    UI.showToast(`Station ${stationId} selected.`, 'info');
    refreshTaskPanel();
  }

  function placeTripod() {
    if (!gameState.inst.stationId) {
      UI.showToast('Select a valid survey station first!', 'error');
      Sound.error();
      return;
    }
    gameState.inst.tripodPlaced = true;
    Sound.tripodPlace();
    UI.showToast('Tripod placed over station.', 'success');
    refreshTaskPanel();
  }

  function mountInstrument() {
    gameState.inst.instrumentMounted = true;
    Sound.click();
    UI.showToast('Theodolite mounted on tripod.', 'success');
    refreshTaskPanel();
  }

  function adjustLegs() {
    gameState.inst.legsAdjusted = true;
    Sound.adjust();
    UI.showToast('Tripod legs adjusted.', 'success');
    refreshTaskPanel();
  }

  function handleCompleteLevel1() {
    const inst = gameState.inst;
    if (!T.isSetupComplete(inst) || !T.isFocused(inst, { focusDist: 65 })) {
      gameState.mistakes += 1;
      gameState.score = Math.max(0, gameState.score - 30);
      Sound.error();
      UI.showToast('Setup incomplete! Check checklist, bubble level, plumb bob & focus.', 'error');
      return;
    }
    gameState.correct += 7;
    gameState.score += 500;
    finishLevel(100, 'Excellent! Your theodolite is centered, levelled, and sharply focused.');
  }

  function handleLockTarget() {
    if (!gameState || gameState.paused || gameState.completed) return;
    if (!gameState.inst.instrumentMounted) {
      UI.showToast('Mount the theodolite before aiming.', 'error');
      return;
    }
    const closest = gameState.closest;
    if (closest && closest.aligned) {
      gameState.inst.lockedTargetId = closest.target.id;
      Sound.lock();
      R.triggerEffect('success');
      UI.showToast(`Target ${closest.target.id} locked! (${closest.quality}% alignment)`, 'success');
    } else {
      Sound.error();
      R.triggerEffect('error');
      UI.showToast('Crosshair not aligned with any target.', 'error');
    }
  }

  function handleRecordLevel2(targetId) {
    const closest = gameState.closest;
    if (!closest || !closest.aligned || closest.target.id !== targetId) {
      gameState.mistakes += 1;
      gameState.score = Math.max(0, gameState.score - 20);
      Sound.error();
      UI.showToast(`Align crosshair with ${targetId} first!`, 'error');
      return;
    }
    const reading = gameState.inst.hzAngle;
    if (targetId === 'T1') gameState.levelData.r1 = reading;
    if (targetId === 'T2') gameState.levelData.r2 = reading;

    gameState.correct += 1;
    gameState.score += 150;
    gameState.history.push({ label: `HZ ${targetId}`, value: `${reading.toFixed(2)}°` });
    Sound.success();
    UI.renderHistory(gameState.history);
    refreshTaskPanel();
  }

  function handleSubmitLevel2(ansDeg) {
    const { r1, r2 } = gameState.levelData;
    if (r1 === null || r2 === null) {
      Sound.error();
      UI.showToast('Record both R₁ and R₂ before submitting.', 'error');
      return;
    }
    if (!Number.isFinite(ansDeg)) {
      Sound.error();
      UI.showToast('Enter a valid numeric angle.', 'error');
      return;
    }
    const trueAngle = M.horizontalAngle(332.5, 41.25); // 68.75°
    const err = Math.abs(ansDeg - trueAngle);
    if (err <= gameState.level.toleranceDeg) {
      const acc = Math.max(80, Math.round(100 - err * 15));
      gameState.correct += 1;
      gameState.score += 350;
      finishLevel(acc, `Spot on! True horizontal angle is ${trueAngle.toFixed(2)}° (error ${err.toFixed(2)}°).`);
    } else {
      gameState.mistakes += 1;
      gameState.score = Math.max(0, gameState.score - 40);
      Sound.error();
      UI.showToast(`Incorrect (${ansDeg.toFixed(2)}°). Remember 0°/360° wraparound!`, 'error');
    }
  }

  function handleRecordLevel3() {
    const closest = gameState.closest;
    if (!closest || !closest.aligned || closest.target.id !== 'TOWER-1') {
      gameState.mistakes += 1;
      gameState.score = Math.max(0, gameState.score - 20);
      Sound.error();
      UI.showToast('Align crosshair with TOWER-1 prism first!', 'error');
      return;
    }
    gameState.levelData.vtAngle = gameState.inst.vtAngle;
    gameState.correct += 1;
    gameState.score += 200;
    gameState.history.push({ label: 'VT TOWER-1', value: `${gameState.inst.vtAngle.toFixed(2)}°` });
    Sound.success();
    UI.renderHistory(gameState.history);
    refreshTaskPanel();
  }

  function handleSubmitLevel3(ansDh) {
    if (gameState.levelData.vtAngle === null) {
      Sound.error();
      UI.showToast('Record the vertical angle α first!', 'error');
      return;
    }
    if (!Number.isFinite(ansDh)) {
      Sound.error();
      UI.showToast('Enter a valid numeric elevation difference.', 'error');
      return;
    }
    const t = gameState.level.targets[0];
    const trueDh = M.elevationDifference(t.distance, t.vt, t.hi, t.ht); // 27.07 m
    const err = Math.abs(ansDh - trueDh);
    if (err <= gameState.level.toleranceMeters) {
      const acc = Math.max(82, Math.round(100 - err * 18));
      gameState.correct += 1;
      gameState.score += 400;
      finishLevel(acc, `Accurate elevation! True ΔH = ${trueDh.toFixed(2)} m (error ${err.toFixed(2)} m).`);
    } else {
      gameState.mistakes += 1;
      gameState.score = Math.max(0, gameState.score - 40);
      Sound.error();
      UI.showToast(`Elevation off by ${err.toFixed(2)} m. Check ΔH = D × tan(α) + HI − HT.`, 'error');
    }
  }

  function handleQuickSetupL4() {
    gameState.inst.tripodPlaced = true;
    gameState.inst.instrumentMounted = true;
    gameState.inst.legsAdjusted = true;
    gameState.inst.plumbX = 0;
    gameState.inst.plumbY = 0;
    Sound.tripodPlace();
    UI.showToast(`Mounted at ${gameState.inst.stationId}. Now level the bubble!`, 'info');
    refreshTaskPanel();
  }

  function handleRecordLevel4(targetId) {
    if (!T.isSetupComplete(gameState.inst)) {
      gameState.mistakes += 1;
      Sound.error();
      UI.showToast('Place, mount, and level the instrument at this station first!', 'error');
      return;
    }
    const closest = gameState.closest;
    if (!closest || !closest.aligned || closest.target.id !== targetId) {
      gameState.mistakes += 1;
      gameState.score = Math.max(0, gameState.score - 20);
      Sound.error();
      UI.showToast(`Align crosshair with ${targetId} first!`, 'error');
      return;
    }

    if (targetId === 'BM-1') {
      gameState.levelData.r1 = gameState.inst.hzAngle;
      gameState.history.push({ label: 'STN-A → BM-1', value: `HZ ${gameState.inst.hzAngle.toFixed(1)}°` });
    } else if (targetId === 'TP-1') {
      gameState.levelData.r2 = gameState.inst.hzAngle;
      gameState.levelData.vt1 = gameState.inst.vtAngle;
      gameState.history.push({
        label: 'STN-A → TP-1',
        value: `HZ ${gameState.inst.hzAngle.toFixed(1)}° | V ${gameState.inst.vtAngle.toFixed(1)}°`
      });
    } else if (targetId === 'TOWER-N') {
      gameState.levelData.vt2 = gameState.inst.vtAngle;
      gameState.history.push({ label: 'STN-B → TOWER-N', value: `V ${gameState.inst.vtAngle.toFixed(1)}°` });
    }

    gameState.correct += 1;
    gameState.score += 150;
    Sound.success();
    UI.renderHistory(gameState.history);
    refreshTaskPanel();
  }

  function handleSubmitLevel4(ansHz, ansDh1, ansDh2) {
    const d = gameState.levelData;
    if (d.r1 === null || d.r2 === null || d.vt1 === null || d.vt2 === null) {
      Sound.error();
      UI.showToast('Complete all field measurements at STN-A and STN-B first!', 'error');
      return;
    }
    if (!Number.isFinite(ansHz) || !Number.isFinite(ansDh1) || !Number.isFinite(ansDh2)) {
      Sound.error();
      UI.showToast('Fill in all three Field Book calculations.', 'error');
      return;
    }

    const trueHz = M.horizontalAngle(345.0, 52.5); // 67.5°
    const trueDh1 = M.elevationDifference(60.0, 6.2, 1.5, 1.5); // 6.519 m
    const trueDh2 = M.elevationDifference(90.0, 21.0, 1.6, 1.4); // 34.748 m

    const errHz = Math.abs(ansHz - trueHz);
    const errDh1 = Math.abs(ansDh1 - trueDh1);
    const errDh2 = Math.abs(ansDh2 - trueDh2);

    if (
      errHz <= gameState.level.toleranceDeg &&
      errDh1 <= gameState.level.toleranceMeters &&
      errDh2 <= gameState.level.toleranceMeters
    ) {
      gameState.correct += 3;
      gameState.score += 550;
      const acc = Math.max(85, Math.round(100 - (errHz + errDh1 + errDh2) * 5));
      finishLevel(acc, 'Outstanding! Your multi-station survey report passed all accuracy checks.');
    } else {
      gameState.mistakes += 1;
      gameState.score = Math.max(0, gameState.score - 50);
      Sound.error();
      UI.showToast('One or more Field Book calculations are outside tolerance. Double-check your math!', 'error');
    }
  }

  function finishLevel(accuracy, feedback) {
    gameState.completed = true;
    const timeBonus = Math.max(0, Math.round((gameState.level.timeBonusLimit - gameState.elapsedSec) * 2));
    const noMistakeBonus = gameState.mistakes === 0 ? 150 : 0;
    const finalScore = Math.max(100, gameState.score + timeBonus + noMistakeBonus);

    const stars = gameState.mistakes === 0 && accuracy >= 92 ? 3 : accuracy >= 80 ? 2 : 1;

    Storage.recordLevelResult(gameState.level.id, finalScore, stars);
    Sound.levelComplete();

    UI.showCompleteModal(
      {
        levelId: gameState.level.id,
        stars,
        score: finalScore,
        accuracy,
        elapsedSec: gameState.elapsedSec,
        correct: gameState.correct,
        mistakes: gameState.mistakes,
        feedback
      },
      gameState.level.id < 4
    );
  }

  function bindGameplayControls() {
    const fineBtn = document.getElementById('ctrl-fine-mode');
    fineBtn.addEventListener('click', () => {
      if (!gameState) return;
      gameState.inst.fineMode = !gameState.inst.fineMode;
      fineBtn.textContent = `Fine: ${gameState.inst.fineMode ? 'ON' : 'OFF'}`;
      fineBtn.classList.toggle('active', gameState.inst.fineMode);
      Sound.click();
    });

    const retBtn = document.getElementById('ctrl-eyepiece-zoom');
    retBtn.addEventListener('click', () => {
      if (!gameState) return;
      gameState.inst.reticleZoom = !gameState.inst.reticleZoom;
      retBtn.textContent = `Reticle: ${gameState.inst.reticleZoom ? 'ON' : 'OFF'}`;
      retBtn.classList.toggle('active', gameState.inst.reticleZoom);
      Sound.click();
    });

    document.getElementById('ctrl-lock').addEventListener('click', handleLockTarget);

    const bindHold = (id, dir) => {
      const el = document.getElementById(id);
      el.addEventListener('mousedown', () => (activeDpadDir = dir));
      el.addEventListener('touchstart', (e) => {
        e.preventDefault();
        activeDpadDir = dir;
      });
    };
    bindHold('ctrl-up', 'up');
    bindHold('ctrl-down', 'down');
    bindHold('ctrl-left', 'left');
    bindHold('ctrl-right', 'right');
    window.addEventListener('mouseup', () => (activeDpadDir = null));
    window.addEventListener('touchend', () => (activeDpadDir = null));

    document.getElementById('btn-hint').addEventListener('click', () => {
      if (!gameState) return;
      const hints = gameState.level.hints;
      showHint(gameState.hintIdx % hints.length);
      gameState.hintIdx += 1;
      Sound.click();
    });

    document.getElementById('btn-close-hint').addEventListener('click', () => {
      document.getElementById('hint-banner').classList.add('hidden');
    });
  }

  function showHint(index) {
    if (!gameState) return;
    const hints = gameState.level.hints;
    if (!hints || !hints[index]) return;
    document.getElementById('hint-text').textContent = hints[index];
    document.getElementById('hint-banner').classList.remove('hidden');
  }

  function bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (!gameState) return;
      const activeScreen = document.querySelector('.screen.active');
      if (!activeScreen || activeScreen.id !== 'screen-game') return;

      if (e.key === 'Escape') {
        e.preventDefault();
        togglePause();
        return;
      }

      // Don't hijack typing inside number/text inputs
      if (document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        if (e.key === 'Enter') {
          const submitBtn = document.querySelector('#task-panel .btn-primary');
          if (submitBtn) submitBtn.click();
        }
        return;
      }

      keysPressed[e.key.toLowerCase()] = true;
      if (e.key === 'Shift') {
        gameState.inst.fineMode = true;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleLockTarget();
      }
      if (e.key === 'Enter') {
        const submitBtn = document.querySelector('#task-panel .btn-primary');
        if (submitBtn) submitBtn.click();
      }
    });

    window.addEventListener('keyup', (e) => {
      keysPressed[e.key.toLowerCase()] = false;
      if (e.key === 'Shift' && gameState) {
        gameState.inst.fineMode = false;
      }
    });
  }

  function bindCanvasMouse() {
    canvas.addEventListener('mousedown', (e) => {
      if (!gameState || gameState.paused) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
      const { stationHitboxes, tripodDragBox } = R.getHitboxes();

      if (
        tripodDragBox &&
        x >= tripodDragBox.x &&
        x <= tripodDragBox.x + tripodDragBox.w &&
        y >= tripodDragBox.y &&
        y <= tripodDragBox.y + tripodDragBox.h
      ) {
        dragState = { mode: 'tripod', active: true, x, y, startX: x, startY: y };
        return;
      }

      for (const st of stationHitboxes) {
        if (Math.hypot(x - st.x, y - st.y) <= st.r) {
          selectStation(st.id);
          return;
        }
      }

      dragState = { mode: 'pan', active: true, x, y, startX: x, startY: y };
    });

    window.addEventListener('mousemove', (e) => {
      if (!dragState.active || !gameState) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((e.clientY - rect.top) / rect.height) * canvas.height;

      if (dragState.mode === 'tripod') {
        dragState.x = x;
        dragState.y = y;
      } else if (dragState.mode === 'pan' && gameState.inst.instrumentMounted) {
        const dx = x - dragState.x;
        const dy = y - dragState.y;
        T.rotate(gameState.inst, dx * 0.12, -dy * 0.1);
        dragState.x = x;
        dragState.y = y;
      }
    });

    window.addEventListener('mouseup', () => {
      if (!dragState.active || !gameState) return;
      if (dragState.mode === 'tripod') {
        const { stationHitboxes } = R.getHitboxes();
        for (const st of stationHitboxes) {
          if (Math.hypot(dragState.x - st.x, dragState.y - st.y) <= st.r + 22) {
            if (!st.station.valid) {
              selectStation(st.id);
            } else {
              gameState.inst.stationId = st.id;
              placeTripod();
            }
            break;
          }
        }
      }
      dragState.active = false;
      dragState.mode = null;
    });
  }

  function togglePause() {
    if (!gameState || gameState.completed) return;
    gameState.paused = !gameState.paused;
    document.getElementById('pause-level-name').textContent = `Level ${gameState.level.id}: ${gameState.level.title}`;
    document.getElementById('modal-pause').classList.toggle('hidden', !gameState.paused);
    Sound.click();
  }

  function startLoop() {
    stopLoop();
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (gameState && !gameState.paused && !gameState.completed) {
      gameState.elapsedSec += dt;

      // Keyboard / D-pad instrument rotation
      if (gameState.inst.instrumentMounted) {
        const speedHz = 36 * dt;
        const speedVt = 24 * dt;
        let dHz = 0;
        let dVt = 0;
        if (keysPressed['a'] || keysPressed['arrowleft'] || activeDpadDir === 'left') dHz -= speedHz;
        if (keysPressed['d'] || keysPressed['arrowright'] || activeDpadDir === 'right') dHz += speedHz;
        if (keysPressed['w'] || keysPressed['arrowup'] || activeDpadDir === 'up') dVt += speedVt;
        if (keysPressed['s'] || keysPressed['arrowdown'] || activeDpadDir === 'down') dVt -= speedVt;
        if (dHz !== 0 || dVt !== 0) {
          T.rotate(gameState.inst, dHz, dVt);
        }
      }

      const targets = getActiveTargets();
      gameState.closest = T.findClosestTarget(gameState.inst, targets);

      R.render(ctx, canvas.width, canvas.height, {
        level: gameState.level,
        inst: gameState.inst,
        targets,
        closest: gameState.closest,
        dragTripod: dragState.mode === 'tripod' ? dragState : null
      });

      UI.updateHUD(gameState);
      UI.updateInstrumentReadouts(gameState, settings);
    }

    rafId = requestAnimationFrame(loop);
  }

  window.addEventListener('DOMContentLoaded', init);
})();
