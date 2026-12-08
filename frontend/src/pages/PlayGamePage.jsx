import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Crosshair,
  RotateCcw,
  Lock,
  Unlock,
  Focus,
  Pause,
  Play,
  Lightbulb,
  Save,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { getLevelConfig } from '../game/levels';
import { traceOpticalPath, normalizeAngle } from '../game/optics';
import { renderOpticalScene } from '../game/canvasRenderer';
import { soundEngine } from '../game/soundEngine';
import { gameAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function PlayGamePage() {
  const { levelId } = useParams();
  const levelNum = Number(levelId) || 1;
  const levelConfig = getLevelConfig(levelNum);
  const { user } = useAuth();
  const navigate = useNavigate();

  const canvasRef = useRef(null);
  const [sessionId, setSessionId] = useState(null);
  const [hzAngle, setHzAngle] = useState(levelConfig.initialHzAngle);
  const [vtAngle, setVtAngle] = useState(levelConfig.initialVtAngle);
  const [calibrationOffset, setCalibrationOffset] = useState(
    levelConfig.requiresCalibration ? levelConfig.initialCalibrationOffset : 0
  );
  const [prisms, setPrisms] = useState(() => levelConfig.prisms.map((p) => ({ ...p })));
  const [selectedPrismId, setSelectedPrismId] = useState(levelConfig.prisms[0]?.id || null);
  const [fogBands, setFogBands] = useState(() => levelConfig.fogBands.map((f) => ({ ...f })));
  const [spotlightAngle, setSpotlightAngle] = useState(levelConfig.spotlight?.angleDeg || 0);

  const [isLocked, setIsLocked] = useState(false);
  const [focused, setFocused] = useState(true);
  const [paused, setPaused] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hintIdx, setHintIdx] = useState(0);
  const [toast, setToast] = useState(null);
  const [missionResult, setMissionResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const dragRef = useRef({ active: false, lastX: 0 });
  const keysRef = useRef({});

  const showToast = useCallback((msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2600);
  }, []);

  // Initialize level & backend session
  useEffect(() => {
    let active = true;
    const cfg = getLevelConfig(levelNum);
    setHzAngle(cfg.initialHzAngle);
    setVtAngle(cfg.initialVtAngle);
    setCalibrationOffset(cfg.requiresCalibration ? cfg.initialCalibrationOffset : 0);
    setPrisms(cfg.prisms.map((p) => ({ ...p })));
    setSelectedPrismId(cfg.prisms[0]?.id || null);
    setFogBands(cfg.fogBands.map((f) => ({ ...f })));
    setSpotlightAngle(cfg.spotlight?.angleDeg || 0);
    setIsLocked(false);
    setFocused(true);
    setPaused(false);
    setMistakes(0);
    setElapsedSec(0);
    setMissionResult(null);

    soundEngine.startAmbient();

    async function initBackendSession() {
      if (!user) return;
      try {
        const res = await gameAPI.start(levelNum);
        if (active) setSessionId(res.data.session.id);

        // Check for saved checkpoint
        const cpRes = await gameAPI.getCheckpoint(levelNum);
        const cp = cpRes.data.checkpoint?.checkpointData;
        if (active && cp && typeof cp.hzAngle === 'number') {
          setHzAngle(cp.hzAngle);
          if (Array.isArray(cp.prisms)) setPrisms(cp.prisms);
          showToast('Restored saved checkpoint.', 'info');
        }
      } catch (err) {
        if (active) {
          showToast(err.response?.data?.error || 'Playing in preview mode.', 'error');
        }
      }
    }
    initBackendSession();

    return () => {
      active = false;
      soundEngine.stopAmbient();
    };
  }, [levelNum, user, showToast]);

  // Real-time optical trace (accounting for calibration offset!)
  const effectiveAngle = hzAngle + calibrationOffset;
  const traceResult = traceOpticalPath({
    origin: levelConfig.origin,
    angleDeg: effectiveAngle,
    prisms,
    targetBeacon: levelConfig.targetBeacon,
    obstacles: levelConfig.obstacles,
    fogBands
  });

  // Animation & Physics Loop
  useEffect(() => {
    let rafId;
    let last = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!paused && !missionResult) {
        setElapsedSec((prev) => {
          const next = prev + dt;
          if (levelConfig.timeLimitSec > 0 && next >= levelConfig.timeLimitSec) {
            handleMissionEnd(true);
          }
          return next;
        });

        // Keyboard continuous rotation
        if (keysRef.current['a']) setHzAngle((a) => a - 32 * dt);
        if (keysRef.current['d']) setHzAngle((a) => a + 32 * dt);
        if (keysRef.current['w']) setVtAngle((v) => Math.min(45, v + 20 * dt));
        if (keysRef.current['s']) setVtAngle((v) => Math.max(-45, v - 20 * dt));

        // Move fog bands
        if (levelConfig.fogBands.length > 0) {
          setFogBands((prev) =>
            prev.map((f) => {
              let ny = f.y + f.speedY * dt;
              let nSpeed = f.speedY;
              if (ny <= f.minY || ny >= f.maxY) nSpeed = -nSpeed;
              return { ...f, y: ny, speedY: nSpeed };
            })
          );
        }

        // Rotate lighthouse spotlight
        if (levelConfig.spotlight) {
          setSpotlightAngle((a) => (a + levelConfig.spotlight.speedDegPerSec * dt) % 360);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        renderOpticalScene(ctx, canvas.width, canvas.height, {
          levelConfig,
          hzAngle: effectiveAngle,
          vtAngle,
          prisms,
          fogBands,
          spotlightAngle,
          traceResult,
          isLocked,
          selectedPrismId,
          timeSec: now / 1000,
          focused
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  });

  const handleToggleLock = useCallback(() => {
    if (paused || missionResult) return;
    soundEngine.laserActivate();
    setIsLocked((prev) => {
      const next = !prev;
      if (next && !traceResult.validConnection) {
        setMistakes((m) => m + 1);
        soundEngine.fail();
        showToast('Viaduct unstable! Align all prisms to destination beacon.', 'error');
      } else if (next && traceResult.validConnection) {
        soundEngine.alignSuccess();
        showToast('Laser Viaduct aligned! Press Enter or Confirm to complete.', 'success');
      }
      return next;
    });
  }, [paused, missionResult, traceResult.validConnection, showToast]);

  const rotateSelectedPrism = useCallback(
    (delta) => {
      if (!selectedPrismId || paused || missionResult) return;
      soundEngine.prismConnect();
      setPrisms((prev) =>
        prev.map((p) => (p.id === selectedPrismId ? { ...p, angleDeg: p.angleDeg + delta } : p))
      );
      setIsLocked(false);
    },
    [selectedPrismId, paused, missionResult]
  );

  const handleCalibrateZero = () => {
    soundEngine.alignSuccess();
    setCalibrationOffset(0);
    showToast('Instrument zero-reference calibrated (0.00° offset).', 'success');
  };

  const handleSaveCheckpoint = async () => {
    if (!user) {
      showToast('Log in to save checkpoints to MySQL.', 'error');
      return;
    }
    try {
      await gameAPI.saveCheckpoint(levelNum, { hzAngle, prisms, calibrationOffset });
      soundEngine.click();
      showToast('Checkpoint saved to MySQL!', 'success');
    } catch {
      showToast('Could not save checkpoint.', 'error');
    }
  };

  const handleMissionEnd = async (timedOut = false) => {
    if (submitting || missionResult) return;
    if (!timedOut && (!isLocked || !traceResult.validConnection)) {
      setMistakes((m) => m + 1);
      soundEngine.fail();
      showToast('Lock a valid Cyan Laser Viaduct before confirming!', 'error');
      return;
    }

    setSubmitting(true);
    const calAcc = Math.max(0, 100 - Math.abs(calibrationOffset) * 15);
    const telemetry = {
      alignmentErrorDeg: traceResult.alignmentErrorDeg,
      nodesConnected: traceResult.nodesConnected,
      completionTime: Math.max(1, Math.round(elapsedSec)),
      mistakes,
      calibrationAccuracy: calAcc,
      viaductStable: !timedOut && traceResult.validConnection
    };

    if (user && sessionId) {
      try {
        const res = await gameAPI.submit({
          sessionId,
          levelNumber: levelNum,
          telemetry,
          calibration: {
            horizontalOffset: calibrationOffset,
            verticalOffset: 0
          }
        });
        const r = res.data.result;
        if (r.session.status === 'COMPLETED') {
          soundEngine.levelComplete();
        } else {
          soundEngine.fail();
        }
        setMissionResult({
          status: r.session.status,
          score: r.session.score,
          accuracy: r.session.accuracy,
          completionTime: r.session.completionTime,
          mistakes: r.session.mistakes,
          stars: r.stars,
          newlyUnlocked: r.newlyUnlocked || []
        });
      } catch (err) {
        showToast(err.response?.data?.error || 'Submission failed.', 'error');
      }
    } else {
      // Guest preview fallback
      const passed = telemetry.viaductStable;
      if (passed) soundEngine.levelComplete();
      else soundEngine.fail();
      setMissionResult({
        status: passed ? 'COMPLETED' : 'FAILED',
        score: passed ? 850 : 100,
        accuracy: passed ? 94.5 : 40,
        completionTime: telemetry.completionTime,
        mistakes,
        stars: passed ? 3 : 0,
        newlyUnlocked: [],
        guest: true
      });
    }
    setSubmitting(false);
  };

  // Keyboard Listeners
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;

      if (e.key === 'Escape') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleToggleLock();
      } else if (k === 'e') {
        rotateSelectedPrism(4);
      } else if (k === 'r') {
        setHzAngle(levelConfig.initialHzAngle);
        setIsLocked(false);
      } else if (k === 'f') {
        setFocused((f) => !f);
      } else if (e.key === 'Enter') {
        handleMissionEnd(false);
      }
    };

    const onKeyUp = (e) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleToggleLock, rotateSelectedPrism, levelConfig.initialHzAngle]);

  // Canvas Mouse Handlers
  const handleCanvasMouseDown = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * 960;
    const my = ((e.clientY - rect.top) / rect.height) * 540;

    for (const p of prisms) {
      if (Math.hypot(mx - p.x, my - p.y) <= p.r + 10) {
        setSelectedPrismId(p.id);
        rotateSelectedPrism(5);
        return;
      }
    }
    dragRef.current = { active: true, lastX: e.clientX };
  };

  const handleCanvasMouseMove = (e) => {
    if (!dragRef.current.active || paused || missionResult) return;
    const dx = e.clientX - dragRef.current.lastX;
    dragRef.current.lastX = e.clientX;
    setHzAngle((a) => a + dx * 0.25);
    setIsLocked(false);
  };

  const handleCanvasMouseUp = () => {
    dragRef.current.active = false;
  };

  const timeRemaining =
    levelConfig.timeLimitSec > 0 ? Math.max(0, Math.ceil(levelConfig.timeLimitSec - elapsedSec)) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
      {!user && (
        <div className="bg-amber-500/15 border border-beacon-gold/40 text-amber-200 px-4 py-2.5 rounded-lg text-sm flex items-center justify-between">
          <span>Playing in Guest Preview mode. Log in to save scores, unlock levels, and earn MySQL achievements!</span>
          <Link to="/login" className="btn-gold text-xs py-1 px-3">
            Login
          </Link>
        </div>
      )}

      {/* Top Game HUD */}
      <div className="maritime-panel px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
            Level {levelConfig.levelNumber} • {levelConfig.difficulty}
          </span>
          <h1 className="text-lg font-bold text-white">{levelConfig.name}</h1>
        </div>

        <div className="flex items-center gap-6 font-mono text-sm">
          <div>
            <span className="text-slate-400 text-xs block">TIME</span>
            <span className={`font-bold ${timeRemaining !== null && timeRemaining < 30 ? 'text-red-400' : 'text-white'}`}>
              {timeRemaining !== null ? `${timeRemaining}s left` : `${Math.floor(elapsedSec)}s`}
            </span>
          </div>
          <div>
            <span className="text-slate-400 text-xs block">MISTAKES</span>
            <span className="font-bold text-amber-300">
              {mistakes} / {levelConfig.maxMistakes}
            </span>
          </div>
          <div>
            <span className="text-slate-400 text-xs block">VIADUCT</span>
            <span className={`font-bold ${traceResult.validConnection ? 'text-emerald-400' : 'text-red-400'}`}>
              {traceResult.validConnection ? 'ALIGNED ✓' : 'UNALIGNED'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={handleSaveCheckpoint} className="btn-ghost-navy text-xs py-1.5 px-3">
            <Save className="w-3.5 h-3.5" /> Checkpoint
          </button>
          <button
            onClick={() => setHintIdx((i) => (i + 1) % levelConfig.hints.length)}
            className="btn-ghost-navy text-xs py-1.5 px-3 text-amber-300 border-amber-500/30"
          >
            <Lightbulb className="w-3.5 h-3.5" /> Next Hint
          </button>
          <button onClick={() => setPaused((p) => !p)} className="btn-ghost-navy text-xs py-1.5 px-3">
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />} {paused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </div>

      {/* Hint Strip */}
      <div className="bg-navy-900/90 border border-cyan-500/20 rounded-lg px-4 py-2 text-xs text-cyan-200 flex items-center gap-2">
        <Lightbulb className="w-4 h-4 text-beacon-gold shrink-0" />
        <span>{levelConfig.hints[hintIdx]}</span>
      </div>

      {/* Main Canvas + Theodolite Console */}
      <div className="grid lg:grid-cols-[1fr_340px] gap-4">
        <div className="maritime-panel p-2 relative overflow-hidden">
          {toast && (
            <div
              className={`absolute top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-lg text-xs font-semibold shadow-lg border ${
                toast.type === 'error'
                  ? 'bg-red-950/95 border-red-500 text-red-200'
                  : toast.type === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500 text-emerald-200'
                  : 'bg-navy-950/95 border-cyan-400 text-cyan-200'
              }`}
            >
              {toast.msg}
            </div>
          )}

          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onMouseLeave={handleCanvasMouseUp}
            className="w-full h-auto rounded-lg cursor-crosshair bg-navy-950"
          />
        </div>

        {/* Theodolite Instrument Console */}
        <aside className="maritime-panel p-4 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
              <h2 className="text-sm font-bold tracking-wider text-cyan-300 flex items-center gap-1.5">
                <Crosshair className="w-4 h-4 text-beacon-gold" /> THEODOLITE CONSOLE
              </h2>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  calibrationOffset === 0
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {calibrationOffset === 0 ? 'CALIBRATED' : `OFFSET +${calibrationOffset}°`}
              </span>
            </div>

            {/* Digital Readouts */}
            <div className="grid grid-cols-2 gap-2 font-mono">
              <div className="bg-navy-950 p-2.5 rounded-lg border border-cyan-500/20">
                <span className="text-[10px] text-slate-400 block">HORIZONTAL ANGLE</span>
                <span className="text-base font-bold text-cyan-300">{normalizeAngle(hzAngle).toFixed(2)}°</span>
              </div>
              <div className="bg-navy-950 p-2.5 rounded-lg border border-cyan-500/20">
                <span className="text-[10px] text-slate-400 block">VERTICAL TILT</span>
                <span className="text-base font-bold text-cyan-300">{vtAngle.toFixed(1)}°</span>
              </div>
              <div className="bg-navy-950 p-2.5 rounded-lg border border-cyan-500/20">
                <span className="text-[10px] text-slate-400 block">ALIGNMENT ERROR</span>
                <span className={`text-sm font-bold ${traceResult.alignmentErrorDeg < 2.5 ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {traceResult.alignmentErrorDeg.toFixed(2)}°
                </span>
              </div>
              <div className="bg-navy-950 p-2.5 rounded-lg border border-cyan-500/20">
                <span className="text-[10px] text-slate-400 block">NODES LINKED</span>
                <span className="text-sm font-bold text-white">
                  {traceResult.nodesConnected} / {prisms.length + 1}
                </span>
              </div>
            </div>

            {/* Calibration Control */}
            {levelConfig.requiresCalibration && calibrationOffset !== 0 && (
              <button onClick={handleCalibrateZero} className="btn-gold w-full text-xs py-2">
                Calibrate Zero-Reference (Fix +{calibrationOffset}°)
              </button>
            )}

            {/* Theodolite Fine Controls */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 block">Transit Scope Rotation (A / D)</label>
              <div className="grid grid-cols-4 gap-1.5">
                <button onClick={() => setHzAngle((a) => a - 5)} className="btn-ghost-navy text-xs py-1.5">-5°</button>
                <button onClick={() => setHzAngle((a) => a - 0.5)} className="btn-ghost-navy text-xs py-1.5">-0.5°</button>
                <button onClick={() => setHzAngle((a) => a + 0.5)} className="btn-ghost-navy text-xs py-1.5">+0.5°</button>
                <button onClick={() => setHzAngle((a) => a + 5)} className="btn-ghost-navy text-xs py-1.5">+5°</button>
              </div>
            </div>

            {/* Prism Controls */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 block">Prism Orientation (Click Prism or E)</label>
              <div className="flex gap-1.5">
                {prisms.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setSelectedPrismId(p.id)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border ${
                      selectedPrismId === p.id
                        ? 'bg-amber-500/20 border-beacon-gold text-amber-300'
                        : 'bg-navy-950 border-slate-700 text-slate-300'
                    }`}
                  >
                    {p.id} ({Math.round(p.angleDeg)}°)
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                <button onClick={() => rotateSelectedPrism(-5)} className="btn-ghost-navy text-xs py-1.5">-5°</button>
                <button onClick={() => rotateSelectedPrism(-1)} className="btn-ghost-navy text-xs py-1.5">-1°</button>
                <button onClick={() => rotateSelectedPrism(1)} className="btn-ghost-navy text-xs py-1.5">+1°</button>
                <button onClick={() => rotateSelectedPrism(5)} className="btn-ghost-navy text-xs py-1.5">+5°</button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button onClick={handleToggleLock} className={isLocked ? 'btn-gold text-xs' : 'btn-ocean text-xs'}>
                {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                {isLocked ? 'Laser Locked' : 'Lock Laser (Space)'}
              </button>
              <button onClick={() => setFocused((f) => !f)} className="btn-ghost-navy text-xs">
                <Focus className="w-3.5 h-3.5" /> {focused ? 'Focused ✓' : 'Focus (F)'}
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-700/60">
            <button
              onClick={() => handleMissionEnd(false)}
              disabled={submitting}
              className="btn-gold w-full text-sm"
            >
              <CheckCircle2 className="w-4 h-4" /> {submitting ? 'Validating on Server...' : 'Confirm Viaduct (Enter)'}
            </button>
            <button
              onClick={() => {
                setHzAngle(levelConfig.initialHzAngle);
                setPrisms(levelConfig.prisms.map((p) => ({ ...p })));
                setIsLocked(false);
              }}
              className="btn-ghost-navy w-full text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Alignment (R)
            </button>
          </div>
        </aside>
      </div>

      {/* Mission Result Modal */}
      {missionResult && (
        <div className="fixed inset-0 z-50 bg-navy-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="maritime-panel p-7 max-w-lg w-full space-y-5 text-center">
            <div className="flex justify-center">
              {missionResult.status === 'COMPLETED' ? (
                <CheckCircle2 className="w-14 h-14 text-emerald-400" />
              ) : (
                <AlertTriangle className="w-14 h-14 text-red-400" />
              )}
            </div>
            <h2 className="text-2xl font-bold text-white">
              {missionResult.status === 'COMPLETED' ? `Level ${levelNum} Complete!` : 'Mission Failed'}
            </h2>

            {missionResult.status === 'COMPLETED' && (
              <div className="text-3xl text-beacon-gold tracking-widest">
                {'★'.repeat(missionResult.stars)}
                {'☆'.repeat(3 - missionResult.stars)}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-navy-950 p-3 rounded-lg">
                <span className="text-slate-400 text-xs block">VALIDATED SCORE</span>
                <strong className="text-lg text-cyan-300 font-mono">{missionResult.score}</strong>
              </div>
              <div className="bg-navy-950 p-3 rounded-lg">
                <span className="text-slate-400 text-xs block">ACCURACY</span>
                <strong className="text-lg text-emerald-400 font-mono">{missionResult.accuracy}%</strong>
              </div>
              <div className="bg-navy-950 p-3 rounded-lg">
                <span className="text-slate-400 text-xs block">TIME TAKEN</span>
                <strong className="text-base text-white font-mono">{missionResult.completionTime}s</strong>
              </div>
              <div className="bg-navy-950 p-3 rounded-lg">
                <span className="text-slate-400 text-xs block">MISTAKES</span>
                <strong className="text-base text-amber-300 font-mono">{missionResult.mistakes}</strong>
              </div>
            </div>

            {/* Scientific Formula Box */}
            <div className="bg-navy-950 border border-cyan-500/20 rounded-lg p-3 text-left text-xs space-y-1">
              <div className="text-beacon-gold font-bold">{levelConfig.formulaInfo.title}</div>
              <div className="font-mono text-cyan-300">{levelConfig.formulaInfo.formula}</div>
              <p className="text-slate-400">{levelConfig.formulaInfo.explanation}</p>
            </div>

            {missionResult.newlyUnlocked?.length > 0 && (
              <div className="bg-emerald-500/15 border border-emerald-500/30 rounded-lg p-3 text-xs text-emerald-200">
                <strong>Achievements Unlocked:</strong>{' '}
                {missionResult.newlyUnlocked.map((a) => a.achievementName).join(', ')}
              </div>
            )}

            <div className="flex flex-wrap gap-3 justify-center pt-2">
              {missionResult.status === 'COMPLETED' && levelNum < 2 && (
                <button onClick={() => navigate(`/play/${levelNum + 1}`)} className="btn-gold">
                  Next Level →
                </button>
              )}
              <button onClick={() => navigate(0)} className="btn-ocean">
                Replay
              </button>
              <button onClick={() => navigate(user ? '/dashboard' : '/')} className="btn-ghost-navy">
                {user ? 'Dashboard' : 'Home'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
