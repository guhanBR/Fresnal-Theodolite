import { Compass } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-cyan-500/15 bg-navy-950/95 py-4 px-6 text-xs text-slate-400">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-slate-300 font-semibold">
          <Compass className="w-4 h-4 text-beacon-gold" />
          <span>G0776 – FRESNEL THEODOLITE</span>
        </div>
        <span>2D Optical Puzzle &amp; Coastal Surveying Simulation • React + Express + Prisma + MySQL</span>
      </div>
    </footer>
  );
}
