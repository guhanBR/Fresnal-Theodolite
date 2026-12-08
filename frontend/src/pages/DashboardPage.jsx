import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Target, Clock, Award, Play, Flame } from 'lucide-react';
import { playerAPI } from '../services/api';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    playerAPI
      .dashboard()
      .then((res) => setData(res.data.dashboard))
      .catch((err) => setError(err.response?.data?.error || 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-12 text-center text-cyan-300">Loading surveyor telemetry...</div>;
  if (error) return <div className="p-12 text-center text-red-400">{error}</div>;

  const { user, statistics, highestScore, unlockedLevels, completedLevels, totalActiveLevels, progress, recentSessions, achievements, dailyChallenges } = data;
  const pct = totalActiveLevels > 0 ? Math.round((completedLevels / totalActiveLevels) * 100) : 0;
  const nextUnlocked = progress.find((p) => p.level.isActive && p.isUnlocked && !p.isCompleted) || progress[0];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest">Surveyor Command</span>
          <h1 className="text-3xl font-bold text-white">Welcome back, {user.username}</h1>
        </div>
        <Link to={`/play/${nextUnlocked?.level?.levelNumber || 1}`} className="btn-gold">
          <Play className="w-4 h-4" /> Continue Playing (Level {nextUnlocked?.level?.levelNumber || 1})
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="maritime-panel p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>TOTAL POINTS</span>
            <Trophy className="w-4 h-4 text-beacon-gold" />
          </div>
          <div className="text-3xl font-extrabold text-white mt-2 font-mono">{statistics.totalPoints}</div>
          <div className="text-xs text-slate-400 mt-1">Best Level Score: {highestScore}</div>
        </div>

        <div className="maritime-panel p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>AVERAGE ACCURACY</span>
            <Target className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-extrabold text-cyan-300 mt-2 font-mono">{statistics.averageAccuracy}%</div>
          <div className="text-xs text-slate-400 mt-1">{statistics.totalAttempts} total attempts</div>
        </div>

        <div className="maritime-panel p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>LEVELS COMPLETED</span>
            <Award className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-400 mt-2 font-mono">
            {completedLevels} / {totalActiveLevels}
          </div>
          <div className="text-xs text-slate-400 mt-1">{unlockedLevels} unlocked</div>
        </div>

        <div className="maritime-panel p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>TOTAL PLAYTIME</span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-extrabold text-white mt-2 font-mono">{statistics.totalPlaytime}s</div>
          <div className="text-xs text-slate-400 mt-1">{achievements.length} achievements unlocked</div>
        </div>
      </div>

      {/* Overall Campaign Progress */}
      <div className="maritime-panel p-5 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="font-semibold text-slate-200">Overall Campaign Progress</span>
          <span className="font-mono text-cyan-300">{pct}%</span>
        </div>
        <div className="w-full h-3 bg-navy-950 rounded-full overflow-hidden border border-slate-700">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-beacon-gold transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Recent Sessions & Daily Challenge */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 maritime-panel p-5 space-y-4">
          <h2 className="text-lg font-bold text-white">Recent Survey Sessions</h2>
          {recentSessions.length === 0 ? (
            <p className="text-sm text-slate-400">No missions recorded yet. Launch Level 1 to begin!</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-400 border-b border-slate-700/60">
                  <tr>
                    <th className="py-2">Level</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">Score</th>
                    <th className="py-2">Accuracy</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {recentSessions.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 font-medium text-slate-200">
                        L{s.level.levelNumber}: {s.level.levelName}
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                            s.status === 'COMPLETED'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : s.status === 'FAILED'
                              ? 'bg-red-500/20 text-red-300'
                              : 'bg-cyan-500/20 text-cyan-300'
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="py-2.5 font-mono text-cyan-300">{s.score}</td>
                      <td className="py-2.5 font-mono">{s.accuracy}%</td>
                      <td className="py-2.5 font-mono text-slate-400">{s.completionTime}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="maritime-panel p-5 space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Flame className="w-5 h-5 text-beacon-gold" /> Daily Challenges
          </h2>
          {dailyChallenges.map((dc) => (
            <div key={dc.id} className="bg-navy-950 p-3.5 rounded-lg border border-amber-500/20 space-y-1">
              <div className="flex justify-between items-center">
                <strong className="text-sm text-beacon-gold">{dc.challengeName}</strong>
                <span className="text-xs font-mono text-emerald-400">+{dc.rewardPoints} pts</span>
              </div>
              <p className="text-xs text-slate-300">{dc.description}</p>
            </div>
          ))}

          <h3 className="text-sm font-bold text-slate-200 pt-2">Recent Achievements</h3>
          {achievements.length === 0 ? (
            <p className="text-xs text-slate-400">Complete missions to unlock achievements.</p>
          ) : (
            <div className="space-y-2">
              {achievements.slice(0, 4).map((a) => (
                <div key={a.id} className="bg-navy-950 px-3 py-2 rounded-lg flex justify-between text-xs">
                  <span className="text-cyan-300 font-semibold">{a.name}</span>
                  <span className="text-beacon-gold font-mono">+{a.points}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
