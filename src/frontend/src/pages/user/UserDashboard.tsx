import { Link } from 'react-router-dom';
import { LogOut, Map, Ticket, Store } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';

export function UserDashboard() {
  const { user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur-xl sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-2.5 rounded-xl text-white font-black text-xl">PG</div>
            <div>
              <h1 className="text-xl font-bold text-white">User Landing</h1>
              <p className="text-xs text-slate-400">Contribute local ground truth and explore neighborhood maps</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden md:block text-sm text-slate-400">{user?.email}</span>
            <button
              onClick={() => signOut()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-red-500/10 border border-slate-700 hover:border-red-500/30 text-slate-300 hover:text-red-400 transition-all"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        <nav className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4">
          <p className="text-xs uppercase tracking-wider text-slate-500 mb-3">Navigation</p>
          <div className="flex flex-wrap gap-3">
            <Link className="px-4 py-2 rounded-xl border border-slate-700 text-sm text-slate-300 hover:border-indigo-500/50" to="/user/home">Home</Link>
            <Link className="px-4 py-2 rounded-xl border border-slate-700 text-sm text-slate-300 hover:border-indigo-500/50" to="/user/map">Map</Link>
            <Link className="px-4 py-2 rounded-xl border border-slate-700 text-sm text-slate-300 hover:border-indigo-500/50" to="/user/tickets">Generate Ticket</Link>
          </div>
        </nav>

        <section className="grid md:grid-cols-2 gap-5">
          <Link to="/user/map" className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 hover:border-emerald-500/40 transition-all">
            <div className="flex items-center gap-3 mb-3">
              <Map className="w-6 h-6 text-emerald-400" />
              <h2 className="text-lg font-semibold text-white">Interactive Map</h2>
            </div>
            <p className="text-sm text-slate-400">Search locations and prioritize registered small shops before generic places.</p>
          </Link>

          <Link to="/user/tickets" className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 hover:border-indigo-500/40 transition-all">
            <div className="flex items-center gap-3 mb-3">
              <Ticket className="w-6 h-6 text-indigo-400" />
              <h2 className="text-lg font-semibold text-white">Ticket Generation</h2>
            </div>
            <p className="text-sm text-slate-400">Submit text insights and optional images for LLM-assisted validation.</p>
          </Link>
        </section>

        <section className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <Store className="w-5 h-5 text-amber-300" />
            <h3 className="font-semibold text-white">Why this user section exists</h3>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            Local vendors, street food stalls, and flea markets are often missing from mainstream map ecosystems.
            Your contributions are stored as structured ground-level intelligence and shown to companies for real-world validation.
          </p>
        </section>
      </main>
    </div>
  );
}
