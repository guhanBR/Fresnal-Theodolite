import { useEffect, useState } from 'react';
import { Shield, Users, Activity, Layers, Trash2 } from 'lucide-react';
import { adminAPI } from '../services/api';

export default function AdminDashboardPage() {
  const [dash, setDash] = useState(null);
  const [users, setUsers] = useState([]);
  const [levels, setLevels] = useState([]);
  const [newLevel, setNewLevel] = useState({
    levelNumber: '',
    levelName: '',
    description: '',
    difficulty: 'Hard',
    isActive: true
  });

  const loadAll = async () => {
    const [dRes, uRes, sRes] = await Promise.all([
      adminAPI.dashboard(),
      adminAPI.users(),
      adminAPI.statistics()
    ]);
    setDash(dRes.data.adminDashboard);
    setUsers(uRes.data.users);
    setLevels(sRes.data.statistics.levels);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleLevelActive = async (lvl) => {
    await adminAPI.updateLevel(lvl.id, { isActive: !lvl.isActive });
    loadAll();
  };

  const handleCreateLevel = async (e) => {
    e.preventDefault();
    await adminAPI.createLevel(newLevel);
    setNewLevel({ levelNumber: '', levelName: '', description: '', difficulty: 'Hard', isActive: true });
    loadAll();
  };

  const handleDeleteLevel = async (id) => {
    await adminAPI.deleteLevel(id);
    loadAll();
  };

  if (!dash) return <div className="p-12 text-center text-cyan-300">Loading Admin Command Center...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div>
        <span className="text-xs font-bold text-beacon-gold uppercase tracking-widest flex items-center gap-1.5">
          <Shield className="w-4 h-4" /> Administrator Control
        </span>
        <h1 className="text-3xl font-bold text-white">System &amp; Analytics Dashboard</h1>
      </div>

      {/* Admin KPIs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="maritime-panel p-5">
          <span className="text-xs text-slate-400 flex items-center gap-1.5"><Users className="w-4 h-4 text-cyan-400" /> TOTAL USERS</span>
          <div className="text-3xl font-bold text-white font-mono mt-2">{dash.totalUsers}</div>
          <span className="text-xs text-slate-400">{dash.totalPlayers} players</span>
        </div>
        <div className="maritime-panel p-5">
          <span className="text-xs text-slate-400 flex items-center gap-1.5"><Activity className="w-4 h-4 text-emerald-400" /> ACTIVE PLAYERS</span>
          <div className="text-3xl font-bold text-emerald-400 font-mono mt-2">{dash.activePlayers}</div>
        </div>
        <div className="maritime-panel p-5">
          <span className="text-xs text-slate-400">GAME SESSIONS</span>
          <div className="text-3xl font-bold text-cyan-300 font-mono mt-2">{dash.totalSessions}</div>
          <span className="text-xs text-slate-400">{dash.completedLevelsCount} completed</span>
        </div>
        <div className="maritime-panel p-5">
          <span className="text-xs text-slate-400 flex items-center gap-1.5"><Layers className="w-4 h-4 text-beacon-gold" /> ACTIVE LEVELS</span>
          <div className="text-3xl font-bold text-beacon-gold font-mono mt-2">{dash.activeLevels}</div>
        </div>
      </div>

      {/* Manage Levels */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="maritime-panel p-5 space-y-4">
          <h2 className="text-lg font-bold text-white">Manage Game Levels</h2>
          <div className="space-y-2.5">
            {levels.map((lvl) => (
              <div key={lvl.id} className="bg-navy-950 p-3 rounded-lg flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm text-white">
                    L{lvl.levelNumber}: {lvl.levelName}
                  </div>
                  <div className="text-xs text-slate-400">
                    {lvl.difficulty} • {lvl._count?.sessions || 0} sessions
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleLevelActive(lvl)}
                    className={`px-2.5 py-1 rounded text-xs font-bold ${
                      lvl.isActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {lvl.isActive ? 'Enabled' : 'Disabled'}
                  </button>
                  {lvl.levelNumber > 2 && (
                    <button onClick={() => handleDeleteLevel(lvl.id)} className="text-red-400 hover:text-red-300 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="maritime-panel p-5 space-y-4">
          <h2 className="text-lg font-bold text-white">Add New Level</h2>
          <form onSubmit={handleCreateLevel} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                placeholder="Level #"
                value={newLevel.levelNumber}
                onChange={(e) => setNewLevel({ ...newLevel, levelNumber: e.target.value })}
                className="bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Difficulty"
                value={newLevel.difficulty}
                onChange={(e) => setNewLevel({ ...newLevel, difficulty: e.target.value })}
                className="bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>
            <input
              type="text"
              required
              placeholder="Level Name"
              value={newLevel.levelName}
              onChange={(e) => setNewLevel({ ...newLevel, levelName: e.target.value })}
              className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
            />
            <textarea
              required
              placeholder="Mission description..."
              value={newLevel.description}
              onChange={(e) => setNewLevel({ ...newLevel, description: e.target.value })}
              className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              rows={2}
            />
            <button type="submit" className="btn-ocean text-xs">
              Create Level
            </button>
          </form>
        </div>
      </div>

      {/* Registered Users Table */}
      <div className="maritime-panel p-5 space-y-3">
        <h2 className="text-lg font-bold text-white">Registered Users</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2">Username</th>
                <th className="py-2">Email</th>
                <th className="py-2">Role</th>
                <th className="py-2">Points</th>
                <th className="py-2">Avg Accuracy</th>
                <th className="py-2">Sessions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-2 font-semibold text-white">{u.username}</td>
                  <td className="py-2 text-slate-400">{u.email}</td>
                  <td className="py-2 font-mono text-xs text-beacon-gold">{u.role}</td>
                  <td className="py-2 font-mono text-cyan-300">{u.statistics?.totalPoints || 0}</td>
                  <td className="py-2 font-mono">{u.statistics?.averageAccuracy || 0}%</td>
                  <td className="py-2 font-mono">{u._count.sessions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
