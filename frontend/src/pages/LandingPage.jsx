import { Link } from 'react-router-dom';
import { Play, BookOpen, LogIn, UserPlus, Sparkles, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="relative overflow-hidden min-h-[calc(100vh-4rem)] flex items-center bg-gradient-to-b from-navy-950 via-navy-900 to-navy-950">
      {/* Animated Fog & Ocean Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-24 right-[-10%] w-[700px] h-[700px] rounded-full bg-beacon-gold/10 blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-16 left-0 right-0 h-28 bg-gradient-to-r from-cyan-500/5 via-slate-300/10 to-cyan-500/5 blur-xl animate-fog-drift" />
        <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-full opacity-35">
          <path
            fill="#0284c7"
            fillOpacity="0.35"
            d="M0,224L60,213.3C120,203,240,181,360,186.7C480,192,600,224,720,229.3C840,235,960,213,1080,197.3C1200,181,1320,171,1380,165.3L1440,160L1440,320L0,320Z"
          />
        </svg>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-16 grid lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-bold tracking-widest uppercase">
            <Sparkles className="w-3.5 h-3.5 text-beacon-gold" /> 2D Optical &amp; Surveying Simulation
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight text-white">
            G0776 – <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-beacon-gold">FRESNEL THEODOLITE</span>
          </h1>

          <p className="text-xl text-beacon-gold font-semibold italic">
            "Master the Light. Align the Beacons. Cross the Chasm."
          </p>

          <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl">
            Take command of coastal lighthouse beacon-prism assemblies. Sight transit scopes, calibrate zero-references,
            calculate vector reflections, and construct straight laser viaducts before sea-fog refraction bands overwhelm the coast.
          </p>

          <div className="flex flex-wrap gap-3.5 pt-2">
            <Link to={user ? '/dashboard' : '/play/1'} className="btn-gold text-base px-6 py-3">
              <Play className="w-5 h-5" /> Start Playing
            </Link>
            <Link to="/instructions" className="btn-ghost-navy text-base px-5 py-3">
              <BookOpen className="w-5 h-5 text-cyan-400" /> How to Play
            </Link>
            {!user && (
              <>
                <Link to="/login" className="btn-ocean text-base px-5 py-3">
                  <LogIn className="w-5 h-5" /> Login
                </Link>
                <Link to="/register" className="btn-ghost-navy text-base px-5 py-3">
                  <UserPlus className="w-5 h-5" /> Register
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Animated Coastal Lighthouse & Prism Illustration */}
        <div className="flex justify-center">
          <div className="maritime-panel p-6 w-full max-w-md relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-cyan-300 font-mono mb-3">
              <span className="flex items-center gap-1.5"><Compass className="w-4 h-4 text-beacon-gold" /> COASTAL SECTOR 07</span>
              <span>BEACON-PRISM ACTIVE</span>
            </div>
            <svg viewBox="0 0 400 280" className="w-full h-auto rounded-lg bg-navy-950 border border-cyan-500/20">
              {/* Spotlight beam */}
              <polygon points="95,70 390,15 390,125" fill="rgba(251,191,36,0.16)" />
              {/* Cliffs */}
              <polygon points="0,280 0,195 130,195 155,280" fill="#133761" />
              <polygon points="275,280 300,210 400,210 400,280" fill="#133761" />
              {/* Lighthouse */}
              <polygon points="65,195 75,85 105,85 115,195" fill="#e2e8f0" />
              <rect x="72" y="130" width="36" height="22" fill="#ef4444" />
              <rect x="73" y="65" width="34" height="20" fill="#0f172a" />
              <circle cx="90" cy="75" r="7" fill="#fbbf24" />
              {/* Laser Viaduct */}
              <line x1="125" y1="185" x2="225" y2="95" stroke="#22d3ee" strokeWidth="3" />
              <line x1="225" y1="95" x2="345" y2="200" stroke="#22d3ee" strokeWidth="3" />
              {/* Prism & Target */}
              <rect x="215" y="83" width="20" height="24" rx="4" fill="#0f172a" stroke="#fbbf24" strokeWidth="2" />
              <circle cx="345" cy="200" r="12" fill="rgba(34,197,94,0.25)" stroke="#22c55e" strokeWidth="2.5" />
            </svg>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-navy-950/80 p-2 rounded-lg border border-cyan-500/15">
                <div className="text-cyan-300 font-bold">2D Optics</div>
                <div className="text-slate-400">Vector Reflection</div>
              </div>
              <div className="bg-navy-950/80 p-2 rounded-lg border border-cyan-500/15">
                <div className="text-beacon-gold font-bold">Sea Fog</div>
                <div className="text-slate-400">Refraction Bands</div>
              </div>
              <div className="bg-navy-950/80 p-2 rounded-lg border border-cyan-500/15">
                <div className="text-emerald-400 font-bold">MySQL</div>
                <div className="text-slate-400">Live Progression</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
