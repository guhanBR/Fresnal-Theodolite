import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Play, CheckCircle2, Clock } from 'lucide-react';
import { levelsAPI, playerAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LevelSelectPage() {
  const { user } = useAuth();
  const [levels, setLevels] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const lvlRes = await levelsAPI.list();
        setLevels(lvlRes.data.levels);
        if (user) {
          const progRes = await playerAPI.progress();
          const map = {};
          for (const p of progRes.data.progress) {
            map[p.levelId] = p;
          }
          setProgressMap(map);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user]);

  if (loading) return <div className="p-12 text-center text-cyan-300">Loading coastal sectors...</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest">Mission Briefing</span>
        <h1 className="text-3xl font-bold text-white">Level Selection</h1>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {levels.map((lvl) => {
          const prog = progressMap[lvl.id];
          const unlocked = user ? (prog ? prog.isUnlocked : lvl.levelNumber === 1) : lvl.levelNumber === 1;
          const completed = prog?.isCompleted || false;

          return (
            <div
              key={lvl.id}
              className={`maritime-panel p-5 flex flex-col justify-between gap-4 ${
                !lvl.isActive || !unlocked ? 'opacity-65' : 'hover:border-cyan-400/50 transition-all'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-beacon-gold">LEVEL {lvl.levelNumber}</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-navy-950 border border-slate-700 text-cyan-300">
                    {lvl.difficulty}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">{lvl.levelName}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{lvl.description}</p>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                {prog?.highestScore ? (
                  <div className="text-xs text-slate-300">
                    Best: <strong className="text-cyan-300 font-mono">{prog.highestScore}</strong>
                    {prog.bestTime && <span className="text-slate-400 ml-2">({prog.bestTime}s)</span>}
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">
                    {!lvl.isActive ? 'Upcoming Module' : completed ? 'Completed' : 'Not completed'}
                  </span>
                )}

                {!lvl.isActive ? (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5" /> Coming Soon
                  </span>
                ) : unlocked ? (
                  <Link to={`/play/${lvl.levelNumber}`} className="btn-ocean text-xs py-1.5 px-3.5">
                    {completed ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {completed ? 'Replay' : 'Launch'}
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                    <Lock className="w-3.5 h-3.5" /> Locked
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
