/* ============================================================
   FRESNAL THEODOLITE - LocalStorage Progress & Settings
   ============================================================ */
window.Fresnal = window.Fresnal || {};

window.Fresnal.Storage = (function () {
  const PROGRESS_KEY = 'fresnal_theodolite_progress_v1';
  const SETTINGS_KEY = 'fresnal_theodolite_settings_v1';

  const DEFAULT_PROGRESS = {
    unlockedLevel: 1,
    levels: {
      1: { completed: false, bestScore: 0, stars: 0 },
      2: { completed: false, bestScore: 0, stars: 0 },
      3: { completed: false, bestScore: 0, stars: 0 },
      4: { completed: false, bestScore: 0, stars: 0 }
    }
  };

  const DEFAULT_SETTINGS = {
    soundEnabled: true,
    volume: 70,
    angleFormat: 'dms',
    hintsEnabled: true
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      if (!raw) return clone(DEFAULT_PROGRESS);
      const parsed = JSON.parse(raw);
      const merged = clone(DEFAULT_PROGRESS);
      if (parsed && typeof parsed.unlockedLevel === 'number') {
        merged.unlockedLevel = Math.max(1, Math.min(4, parsed.unlockedLevel));
      }
      if (parsed && parsed.levels) {
        [1, 2, 3, 4].forEach((id) => {
          if (parsed.levels[id]) {
            merged.levels[id] = {
              completed: Boolean(parsed.levels[id].completed),
              bestScore: Number(parsed.levels[id].bestScore) || 0,
              stars: Number(parsed.levels[id].stars) || 0
            };
          }
        });
      }
      return merged;
    } catch {
      return clone(DEFAULT_PROGRESS);
    }
  }

  function saveProgress(progress) {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }

  function recordLevelResult(levelId, score, stars) {
    const progress = loadProgress();
    const cur = progress.levels[levelId] || { completed: false, bestScore: 0, stars: 0 };
    cur.completed = true;
    cur.bestScore = Math.max(cur.bestScore, score);
    cur.stars = Math.max(cur.stars, stars);
    progress.levels[levelId] = cur;
    if (levelId >= progress.unlockedLevel && levelId < 4) {
      progress.unlockedLevel = levelId + 1;
    }
    saveProgress(progress);
    return progress;
  }

  function resetProgress() {
    const fresh = clone(DEFAULT_PROGRESS);
    saveProgress(fresh);
    return fresh;
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return clone(DEFAULT_SETTINGS);
      return Object.assign(clone(DEFAULT_SETTINGS), JSON.parse(raw));
    } catch {
      return clone(DEFAULT_SETTINGS);
    }
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }

  return {
    loadProgress,
    saveProgress,
    recordLevelResult,
    resetProgress,
    loadSettings,
    saveSettings
  };
})();
