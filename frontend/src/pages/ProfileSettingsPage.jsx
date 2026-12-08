import { useEffect, useState } from 'react';
import { User, Settings as SettingsIcon } from 'lucide-react';
import { playerAPI } from '../services/api';
import { soundEngine } from '../game/soundEngine';

export function ProfilePage() {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    playerAPI.profile().then((res) => setProfile(res.data.profile));
  }, []);

  if (!profile) return <div className="p-12 text-center text-cyan-300">Loading profile...</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="maritime-panel p-6 flex items-center gap-4">
        <div className="p-4 rounded-2xl bg-cyan-500/15 border border-cyan-400/30">
          <User className="w-10 h-10 text-cyan-300" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">{profile.username}</h1>
          <p className="text-sm text-slate-400">{profile.email} • Role: {profile.role}</p>
          <p className="text-xs text-slate-500 mt-1">
            Joined {new Date(profile.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      <div className="maritime-panel p-6 grid sm:grid-cols-3 gap-4 text-center">
        <div className="bg-navy-950 p-4 rounded-xl">
          <div className="text-xs text-slate-400">TOTAL POINTS</div>
          <div className="text-2xl font-bold text-beacon-gold font-mono mt-1">
            {profile.statistics?.totalPoints || 0}
          </div>
        </div>
        <div className="bg-navy-950 p-4 rounded-xl">
          <div className="text-xs text-slate-400">AVG ACCURACY</div>
          <div className="text-2xl font-bold text-cyan-300 font-mono mt-1">
            {profile.statistics?.averageAccuracy || 0}%
          </div>
        </div>
        <div className="bg-navy-950 p-4 rounded-xl">
          <div className="text-xs text-slate-400">COMPLETED LEVELS</div>
          <div className="text-2xl font-bold text-emerald-400 font-mono mt-1">
            {profile.statistics?.totalCompletedLevels || 0}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const [settings, setSettings] = useState({ soundEnabled: true, musicEnabled: true, difficulty: 'medium' });
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    playerAPI.profile().then((res) => {
      if (res.data.profile?.settings) {
        setSettings(res.data.profile.settings);
      }
    });
  }, []);

  const handleSave = async (next) => {
    setSettings(next);
    soundEngine.setPreferences(next);
    await playerAPI.updateSettings(next);
    setSavedMsg('Settings saved to MySQL!');
    setTimeout(() => setSavedMsg(''), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <h1 className="text-3xl font-bold text-white flex items-center gap-2">
        <SettingsIcon className="w-7 h-7 text-cyan-400" /> Surveyor Settings
      </h1>

      <div className="maritime-panel p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-white">Sound Effects</h3>
            <p className="text-xs text-slate-400">Laser activation, prism connection, and alignment audio</p>
          </div>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => handleSave({ ...settings, soundEnabled: e.target.checked })}
            className="w-5 h-5 accent-cyan-400"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-white">Ocean &amp; Lighthouse Ambience</h3>
            <p className="text-xs text-slate-400">Coastal waves and ambient soundscape during missions</p>
          </div>
          <input
            type="checkbox"
            checked={settings.musicEnabled}
            onChange={(e) => handleSave({ ...settings, musicEnabled: e.target.checked })}
            className="w-5 h-5 accent-cyan-400"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-white">Preferred Difficulty</h3>
            <p className="text-xs text-slate-400">Default optical assistance profile</p>
          </div>
          <select
            value={settings.difficulty}
            onChange={(e) => handleSave({ ...settings, difficulty: e.target.value })}
            className="bg-navy-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white"
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        {savedMsg && <div className="text-xs text-emerald-400 font-semibold">{savedMsg}</div>}
      </div>
    </div>
  );
}
