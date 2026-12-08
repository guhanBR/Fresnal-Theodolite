import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { leaderboardAPI, playerAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AchievementsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const req = user ? playerAPI.achievements() : leaderboardAPI.achievements();
    req
      .then((res) => setItems(res.data.achievements))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) return <div className="p-12 text-center text-cyan-300">Loading achievements...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div>
        <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest">Honors &amp; Medals</span>
        <h1 className="text-3xl font-bold text-white flex items-center gap-2">
          <Award className="w-7 h-7 text-beacon-gold" /> Achievements
        </h1>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {items.map((a) => (
          <div
            key={a.id}
            className={`maritime-panel p-5 flex items-start gap-4 ${
              a.unlocked ? 'border-emerald-500/40' : 'opacity-75'
            }`}
          >
            <div className="p-3 rounded-xl bg-navy-950 border border-slate-700">
              {a.unlocked ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
              ) : (
                <Lock className="w-6 h-6 text-slate-500" />
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white">{a.achievementName}</h3>
                <span className="text-xs font-mono text-beacon-gold">+{a.points} pts</span>
              </div>
              <p className="text-xs text-slate-300 mt-1">{a.description}</p>
              {a.unlockedAt && (
                <div className="text-[11px] text-emerald-400 mt-2">
                  Unlocked {new Date(a.unlockedAt).toLocaleDateString()}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
