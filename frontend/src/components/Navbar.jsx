import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Compass, LogOut, Shield, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const navLinks = [
    { to: '/', label: 'Home' },
    ...(user ? [{ to: '/dashboard', label: 'Dashboard' }] : []),
    { to: '/play/1', label: 'Play Game' },
    { to: '/levels', label: 'Level Selection' },
    { to: '/instructions', label: 'Instructions' },
    { to: '/leaderboard', label: 'Leaderboard' },
    { to: '/achievements', label: 'Achievements' },
    ...(user
      ? [
          { to: '/profile', label: 'Profile' },
          { to: '/settings', label: 'Settings' }
        ]
      : []),
    ...(user?.role === 'ADMIN' ? [{ to: '/admin', label: 'Admin' }] : [])
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 bg-navy-950/90 backdrop-blur-md border-b border-cyan-500/20">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 text-white font-bold tracking-wide">
          <Compass className="w-7 h-7 text-beacon-gold" />
          <span className="text-sm sm:text-base">
            G0776 <span className="text-cyan-400">FRESNEL THEODOLITE</span>
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30'
                    : 'text-slate-300 hover:text-white hover:bg-navy-800'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <>
              <div className="flex items-center gap-2 text-xs bg-navy-800 px-3 py-1.5 rounded-full border border-cyan-500/20">
                {user.role === 'ADMIN' && <Shield className="w-3.5 h-3.5 text-beacon-gold" />}
                <span className="text-slate-200 font-semibold">{user.username}</span>
              </div>
              <button onClick={handleLogout} className="btn-ghost-navy text-xs py-1.5 px-3">
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost-navy text-sm py-1.5 px-3.5">
                Login
              </Link>
              <Link to="/register" className="btn-ocean text-sm py-1.5 px-3.5">
                Register
              </Link>
            </>
          )}
        </div>

        <button className="lg:hidden p-2 text-slate-300" onClick={() => setOpen(!open)}>
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden bg-navy-900 border-b border-cyan-500/20 px-4 py-3 flex flex-col gap-2">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setOpen(false)}
              className="px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-navy-800"
            >
              {link.label}
            </Link>
          ))}
          {user ? (
            <button onClick={handleLogout} className="btn-ghost-navy text-sm justify-start">
              Logout ({user.username})
            </button>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link to="/login" onClick={() => setOpen(false)} className="btn-ghost-navy text-sm flex-1">
                Login
              </Link>
              <Link to="/register" onClick={() => setOpen(false)} className="btn-ocean text-sm flex-1">
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
