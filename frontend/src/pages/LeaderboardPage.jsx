import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { leaderboardAPI } from '../services/api';

export default function LeaderboardPage() {
  const [rows, setRows] = useState([]);
  const [sort, setSort] = useState('score');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    leaderboardAPI
      .list(sort)
      .then((res) => setRows(res.data.leaderboard))
      .finally(() => setLoading(false));
  }, [sort]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest">Global Rankings</span>
          <h1 className="text-3xl font-bold text-white flex items-center gap-2">
            <Trophy className="w-7 h-7 text-beacon-gold" /> Surveyor Leaderboard
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Sort by:</span>
          {[
            { id: 'score', label: 'Highest Score' },
            { id: 'accuracy', label: 'Best Accuracy' },
            { id: 'fastest', label: 'Fastest Time' },
            { id: 'achievements', label: 'Most Achievements' }
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setSort(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                sort === opt.id
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-navy-900 border-slate-700 text-slate-300 hover:bg-navy-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="maritime-panel overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-cyan-300">Loading MySQL leaderboard...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-navy-950 text-xs text-slate-400 uppercase">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Surveyor</th>
                  <th className="px-4 py-3">Total Score</th>
                  <th className="px-4 py-3">Highest Level</th>
                  <th className="px-4 py-3">Avg Accuracy</th>
                  <th className="px-4 py-3">Achievements</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {rows.map((r) => (
                  <tr key={r.userId} className="hover:bg-navy-800/40">
                    <td className="px-4 py-3 font-mono font-bold text-beacon-gold">#{r.rank}</td>
                    <td className="px-4 py-3 font-semibold text-white">{r.username}</td>
                    <td className="px-4 py-3 font-mono text-cyan-300">{r.totalScore}</td>
                    <td className="px-4 py-3 font-mono">Level {r.highestLevelCompleted}</td>
                    <td className="px-4 py-3 font-mono text-emerald-400">{r.averageAccuracy}%</td>
                    <td className="px-4 py-3 font-mono">{r.totalAchievements}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
