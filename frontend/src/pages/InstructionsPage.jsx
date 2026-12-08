import { BookOpen, Compass, Zap, Eye } from 'lucide-react';

export default function InstructionsPage() {
  const topics = [
    {
      icon: Compass,
      title: '1. Theodolite & Its Components',
      body: 'A transit theodolite measures precision horizontal and vertical angles using graduated circles, a rotating alidade, an optical telescope with crosshairs, and a tribrach levelling base.'
    },
    {
      icon: Zap,
      title: '2. Law of Reflection & Prisms',
      body: 'Every beacon-prism reflects the incident laser vector d across its surface normal n using r = d − 2(d · n)n, ensuring the angle of incidence equals the angle of reflection (θᵢ = θᵣ).'
    },
    {
      icon: Eye,
      title: '3. Sea-Fog Refraction vs Visibility',
      body: 'Standard sea-fog bands attenuate beam brightness (visual obscurity only), whereas dense refraction bands physically deflect the optical ray by Δθ. Watch for the amber REFRACTED indicator!'
    },
    {
      icon: BookOpen,
      title: '4. Instrument Calibration & Angles',
      body: 'Before sighting in Level 2, remove any zero-reference horizontal offset. Uncalibrated instruments introduce systematic angular errors into every reading.'
    }
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div>
        <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest">Educational Simulation Mode</span>
        <h1 className="text-3xl font-bold text-white">Optical Principles &amp; Controls</h1>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {topics.map((t) => {
          const Icon = t.icon;
          return (
            <div key={t.title} className="maritime-panel p-5 space-y-2">
              <h2 className="font-bold text-beacon-gold flex items-center gap-2">
                <Icon className="w-5 h-5 text-cyan-400" /> {t.title}
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">{t.body}</p>
            </div>
          );
        })}
      </div>

      <div className="maritime-panel p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Interactive Control Guide</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            ['A / D or Drag', 'Rotate instrument horizontally'],
            ['W / S', 'Adjust telescope vertical tilt'],
            ['Click Prism / E', 'Select & rotate prism mirror'],
            ['Space', 'Lock / unlock active laser beam'],
            ['F', 'Toggle optical focus'],
            ['R', 'Reset current alignment'],
            ['Enter', 'Confirm & validate viaduct'],
            ['ESC', 'Pause / resume mission']
          ].map(([key, desc]) => (
            <div key={key} className="bg-navy-950 p-3 rounded-lg border border-slate-800">
              <kbd className="px-2 py-0.5 bg-navy-800 border border-cyan-500/30 rounded text-cyan-300 font-mono">
                {key}
              </kbd>
              <div className="text-slate-300 mt-1.5">{desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
